import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import { Conexao, PerfilComunidade } from "../models/Comunidade.js";
import { Candidatura, PerfilEmpresa, Vaga } from "../models/Empresarial.js";
import { imagensDe } from "../models/Imagem.js";
import { Empresa, Usuaria } from "../models/index.js";
import { Conversa, Mensagem, Notificacao } from "../models/Interacao.js";
import { Bloqueio, ConversaDireta, MensagemDireta } from "../models/RedeSocial.js";
import { ConversaPreferencia, Presenca } from "../models/Social.js";
import * as Chat from "./chat.js";
import { notificar } from "./notificacoes.js";
import { perfisOcultos } from "./privacidade.js";
import { aoMudarPresenca, emitir, estaOnline } from "./tempoReal.js";

/*
 * Mensagens no estilo Direct. Junta os dois tipos de conversa que já existiam:
 *   "d<id>" — entre candidatas (CONVERSA_DIRETA / MENSAGEM_DIRETA)
 *   "c<id>" — entre candidata e empresa, ligada a uma candidatura ou iniciada pela empresa sem candidatura (CONVERSA / MENSAGEM)
 * Nada do formato antigo foi removido: este serviço só lê e grava nas mesmas tabelas.
 */

export const TEMAS = ["bloom", "vinho", "lavanda", "por-do-sol", "menta", "noite"];
export const LIMITE_TEXTO = 1000;
const POR_PAGINA = 50;

export function lerRefConversa(valor) {
  const m = /^([dc])([1-9]\d{0,9})$/.exec(String(valor ?? ""));
  return m ? { tipo: m[1], id: Number(m[2]), ref: m[0] } : null;
}

/* ------------------------------------------------------------------ conversa e lados */

/** Carrega a conversa se `quem` participa dela. Devolve também quem é a outra pessoa. */
export async function carregarConversa(ref, quem) {
  const alvo = lerRefConversa(ref);
  if (!alvo) return null;
  if (alvo.tipo === "d") {
    if (quem.tipo !== "usuaria") return null;
    const c = await ConversaDireta.findByPk(alvo.id);
    if (!c || (c.usuariaA !== quem.id && c.usuariaB !== quem.id)) return null;
    const outra = c.usuariaA === quem.id ? c.usuariaB : c.usuariaA;
    return { ...alvo, linha: c, outro: { tipo: "usuaria", id: outra } };
  }
  const c = await Conversa.findByPk(alvo.id);
  if (!c) return null;
  if (quem.tipo === "usuaria" && c.usuariaId !== quem.id) return null;
  if (quem.tipo === "empresa" && c.empresaId !== quem.id) return null;
  return { ...alvo, linha: c, outro: quem.tipo === "usuaria" ? { tipo: "empresa", id: c.empresaId } : { tipo: "usuaria", id: c.usuariaId } };
}

const ModeloMensagem = (tipo) => (tipo === "d" ? MensagemDireta : Mensagem);
const daOutraPessoa = (conv, quem) => (conv.tipo === "d" ? { autoraId: { [Op.ne]: quem.id } } : { autorTipo: { [Op.ne]: quem.tipo } });
const minhaMensagem = (conv, m, quem) => (conv.tipo === "d" ? m.autoraId === quem.id : m.autorTipo === quem.tipo);

async function preferencias(refs, conta) {
  if (!refs.length) return new Map();
  const linhas = await ConversaPreferencia.findAll({ where: { ref: { [Op.in]: refs }, contaTipo: conta.tipo, contaId: conta.id } });
  return new Map(linhas.map((p) => [p.ref, p]));
}

async function preferencia(ref, conta) {
  return (await preferencias([ref], conta)).get(ref) ?? null;
}

async function salvarPreferencia(ref, conta, mudancas) {
  const [linha] = await ConversaPreferencia.findOrCreate({ where: { ref, contaTipo: conta.tipo, contaId: conta.id } });
  await linha.update({ ...mudancas, atualizadaEm: new Date() });
  return linha;
}

/* ------------------------------------------------------------------ pessoas */

async function contas(lista) {
  const ids = (tipo) => [...new Set(lista.filter((c) => c.tipo === tipo).map((c) => c.id))];
  const idsU = ids("usuaria");
  const idsE = ids("empresa");
  const [us, es, fotosU, fotosE, perfis, perfisE] = await Promise.all([
    idsU.length ? Usuaria.findAll({ attributes: ["id", "nome"], where: { id: { [Op.in]: idsU } } }) : [],
    idsE.length ? Empresa.findAll({ attributes: ["id", "nome"], where: { id: { [Op.in]: idsE } } }) : [],
    imagensDe("usuaria", idsU),
    imagensDe("empresa", idsE),
    idsU.length ? PerfilComunidade.findAll({ attributes: ["usuariaId", "area"], where: { usuariaId: { [Op.in]: idsU } } }) : [],
    idsE.length ? PerfilEmpresa.findAll({ attributes: ["empresaId", "areaAtuacao"], where: { empresaId: { [Op.in]: idsE } } }) : [],
  ]);
  const nomeU = new Map(us.map((u) => [u.id, u.nome]));
  const nomeE = new Map(es.map((e) => [e.id, e.nome]));
  const areaU = new Map(perfis.map((p) => [p.usuariaId, p.area]));
  const areaE = new Map(perfisE.map((p) => [p.empresaId, p.areaAtuacao]));
  return (c) =>
    c.tipo === "empresa"
      ? { tipo: "empresa", id: c.id, nome: nomeE.get(c.id) ?? "Conta removida", foto: fotosE.get(c.id)?.foto ?? null, detalhe: areaE.get(c.id) || "Empresa" }
      : { tipo: "usuaria", id: c.id, nome: nomeU.get(c.id) ?? "Conta removida", foto: fotosU.get(c.id)?.foto ?? null, detalhe: areaU.get(c.id) || "Integrante da Bloom" };
}

/* ------------------------------------------------------------------ presença */

async function mostraAtividade(lista) {
  if (!lista.length) return new Map();
  const linhas = await Presenca.findAll({ where: { [Op.or]: lista.map((c) => ({ contaTipo: c.tipo, contaId: c.id })) } });
  const mapa = new Map(linhas.map((p) => [`${p.contaTipo}:${p.contaId}`, p]));
  return (c) => mapa.get(`${c.tipo}:${c.id}`) ?? null;
}

/**
 * Presença de `alvo` vista por `quem`. Como no Instagram, só aparece se as DUAS pessoas
 * deixam o status de atividade visível. Sem isso, nada é informado.
 */
function presencaVista(alvo, quem, dados) {
  const doAlvo = dados(alvo);
  const meu = dados(quem);
  if (doAlvo?.mostrarAtividade === false || meu?.mostrarAtividade === false) return { visivel: false };
  return { visivel: true, online: estaOnline(alvo), ultimoAcesso: doAlvo?.ultimoAcesso ?? null };
}

export async function lerConfiguracao(quem) {
  const linha = await Presenca.findOne({ where: { contaTipo: quem.tipo, contaId: quem.id } });
  return { mostrarAtividade: linha ? linha.mostrarAtividade !== false : true };
}

export async function salvarConfiguracao(quem, { mostrarAtividade }) {
  const [linha] = await Presenca.findOrCreate({ where: { contaTipo: quem.tipo, contaId: quem.id } });
  await linha.update({ mostrarAtividade: Boolean(mostrarAtividade) });
  await anunciarPresenca(quem, estaOnline(quem));
  return { mostrarAtividade: Boolean(mostrarAtividade) };
}

/** Todas as pessoas com quem `quem` tem conversa (para avisar mudanças de presença). */
async function contatos(quem) {
  const lista = [];
  if (quem.tipo === "usuaria") {
    const ds = await ConversaDireta.findAll({ attributes: ["usuariaA", "usuariaB", "estado"], where: { [Op.or]: [{ usuariaA: quem.id }, { usuariaB: quem.id }], estado: "aceita" } });
    for (const c of ds) lista.push({ tipo: "usuaria", id: c.usuariaA === quem.id ? c.usuariaB : c.usuariaA });
    const cs = await Conversa.findAll({ attributes: ["empresaId"], where: { usuariaId: quem.id } });
    for (const c of cs) lista.push({ tipo: "empresa", id: c.empresaId });
  } else {
    const cs = await Conversa.findAll({ attributes: ["usuariaId"], where: { empresaId: quem.id } });
    for (const c of cs) lista.push({ tipo: "usuaria", id: c.usuariaId });
  }
  const unicos = new Map(lista.map((c) => [`${c.tipo}:${c.id}`, c]));
  return [...unicos.values()];
}

async function anunciarPresenca(conta, online) {
  const agora = new Date();
  if (!online) {
    const [linha] = await Presenca.findOrCreate({ where: { contaTipo: conta.tipo, contaId: conta.id } });
    await linha.update({ ultimoAcesso: agora });
  }
  const pessoas = (await contatos(conta)).filter(estaOnline);
  if (!pessoas.length) return;
  const dados = await mostraAtividade([conta, ...pessoas]);
  for (const p of pessoas) {
    const vista = presencaVista(conta, p, dados);
    emitir(p, "presenca", { conta, ...(vista.visivel ? { online, ultimoAcesso: online ? null : agora } : { online: false, oculta: true }) });
  }
}

aoMudarPresenca(anunciarPresenca);

/* ------------------------------------------------------------------ status das mensagens */

function status(m, minha) {
  if (!minha) return null;
  if (m.lidaEm) return "vista";
  if (m.entregueEm) return "entregue";
  return "enviada";
}

function mensagemJson(conv, m, quem, imagem = null, publicacao = null) {
  const minha = minhaMensagem(conv, m, quem);
  return {
    id: m.id,
    texto: m.apagadaEm ? "" : m.texto,
    apagada: Boolean(m.apagadaEm),
    imagem: m.apagadaEm ? null : imagem,
    publicacao,
    minha,
    enviadaEm: m.enviadaEm,
    status: status(m, minha),
    entregueEm: minha ? (m.entregueEm ?? null) : undefined,
    lidaEm: minha ? (m.lidaEm ?? null) : undefined,
  };
}

/** Marca como entregues as mensagens que chegaram para `quem` e avisa quem enviou. */
async function confirmarEntrega(quem, convs) {
  for (const conv of convs) {
    const Modelo = ModeloMensagem(conv.tipo);
    const pendentes = await Modelo.findAll({
      attributes: ["id"],
      where: { conversaId: conv.id, ...daOutraPessoa(conv, quem), entregueEm: { [Op.is]: null } },
    });
    if (!pendentes.length) continue;
    const ids = pendentes.map((m) => m.id);
    await Modelo.update({ entregueEm: new Date() }, { where: { id: { [Op.in]: ids } } });
    emitir(conv.outro, "entregue", { conversa: conv.ref, ids });
  }
}

/* ------------------------------------------------------------------ listar conversas */

function visivelNaCaixa(conv, quem, caixa) {
  if (conv.tipo === "c") return caixa === "principal";
  const c = conv.linha;
  const recebida = c.iniciadaPor && c.iniciadaPor !== quem.id;
  if (c.estado === "aceita") return caixa === "principal";
  if (c.estado === "pendente") return recebida ? caixa === "solicitacoes" : caixa === "principal";
  return !recebida && caixa === "principal"; // recusada: só quem enviou continua vendo
}

export async function listar(quem, caixa = "principal") {
  const convs = [];
  if (quem.tipo === "usuaria") {
    const ds = await ConversaDireta.findAll({ where: { [Op.or]: [{ usuariaA: quem.id }, { usuariaB: quem.id }] }, order: [["atualizadaEm", "DESC"]], limit: 200 });
    for (const c of ds) convs.push({ tipo: "d", id: c.id, ref: `d${c.id}`, linha: c, outro: { tipo: "usuaria", id: c.usuariaA === quem.id ? c.usuariaB : c.usuariaA } });
  }
  const cs = await Conversa.findAll({ where: quem.tipo === "empresa" ? { empresaId: quem.id } : { usuariaId: quem.id }, order: [["atualizadaEm", "DESC"]], limit: 200 });
  for (const c of cs) convs.push({ tipo: "c", id: c.id, ref: `c${c.id}`, linha: c, outro: quem.tipo === "usuaria" ? { tipo: "empresa", id: c.empresaId } : { tipo: "usuaria", id: c.usuariaId } });

  const daCaixa = convs.filter((c) => visivelNaCaixa(c, quem, caixa));
  const outrasCaixas = convs.filter((c) => !visivelNaCaixa(c, quem, caixa));
  await confirmarEntrega(quem, convs);

  const refs = daCaixa.map((c) => c.ref);
  const idsD = daCaixa.filter((c) => c.tipo === "d").map((c) => c.id);
  const idsC = daCaixa.filter((c) => c.tipo === "c").map((c) => c.id);
  const [prefs, msgsD, msgsC, pessoa, bloqueios, dadosPresenca, candidaturas] = await Promise.all([
    preferencias(refs, quem),
    idsD.length ? MensagemDireta.findAll({ where: { conversaId: { [Op.in]: idsD } }, order: [["id", "DESC"]] }) : [],
    idsC.length ? Mensagem.findAll({ where: { conversaId: { [Op.in]: idsC } }, order: [["id", "DESC"]] }) : [],
    contas(daCaixa.map((c) => c.outro)),
    quem.tipo === "usuaria" ? Chat.bloqueadasPor(quem.id) : { euBloqueei: new Set(), meBloquearam: new Set() },
    mostraAtividade([quem, ...daCaixa.map((c) => c.outro)]),
    idsC.length ? Candidatura.findAll({ attributes: ["id", "vagaId"], where: { id: { [Op.in]: daCaixa.filter((c) => c.tipo === "c" && c.linha.candidaturaId).map((c) => c.linha.candidaturaId) } } }) : [],
  ]);
  const vagas = candidaturas.length ? await Vaga.findAll({ attributes: ["id", "titulo"], where: { id: { [Op.in]: candidaturas.map((c) => c.vagaId) } } }) : [];
  const tituloVaga = new Map(candidaturas.map((c) => [c.id, vagas.find((v) => v.id === c.vagaId)?.titulo ?? null]));
  const prefsOutros = await Promise.all(daCaixa.filter((c) => c.tipo === "c").map(async (c) => [c.ref, await preferencia(c.ref, c.outro)]));
  const bloqueioC = new Map(prefsOutros.map(([ref, p]) => [ref, Boolean(p?.bloqueadaEm)]));
  const ultimas = [];
  const itens = [];

  for (const conv of daCaixa) {
    const pref = prefs.get(conv.ref);
    const corte = pref?.ocultaAteId ?? null;
    const todas = (conv.tipo === "d" ? msgsD : msgsC).filter((m) => m.conversaId === conv.id && (corte === null || m.id > corte));
    if (corte !== null && !todas.length) continue; // excluída da caixa e sem mensagens novas
    const ultima = todas[0];
    if (ultima) ultimas.push({ conv, m: ultima });
    const bloqueio =
      conv.tipo === "d"
        ? bloqueios.euBloqueei.has(conv.outro.id)
          ? "eu"
          : bloqueios.meBloquearam.has(conv.outro.id)
            ? "outra"
            : null
        : pref?.bloqueadaEm
          ? "eu"
          : bloqueioC.get(conv.ref)
            ? "outra"
            : null;
    itens.push({
      ref: conv.ref,
      tipo: conv.tipo === "d" ? "candidatas" : "empresa",
      participante: pessoa(conv.outro),
      vaga: conv.tipo === "c" ? tituloVaga.get(conv.linha.candidaturaId) : null,
      ultima,
      ultimaEm: ultima?.enviadaEm ?? conv.linha.criadaEm,
      ultimaMinha: Boolean(ultima && minhaMensagem(conv, ultima, quem)),
      ultimaStatus: ultima && minhaMensagem(conv, ultima, quem) ? status(ultima, true) : null,
      naoLidas: todas.filter((m) => !minhaMensagem(conv, m, quem) && !m.lidaEm && !m.apagadaEm).length,
      fixada: Boolean(pref?.fixadaEm),
      fixadaEm: pref?.fixadaEm ?? null,
      silenciada: Boolean(pref?.silenciada),
      tema: pref?.tema ?? "bloom",
      bloqueio,
      estado: conv.tipo === "d" ? conv.linha.estado : "aceita",
      enviadaPorMim: conv.tipo === "d" ? conv.linha.iniciadaPor === quem.id : null,
      presenca: presencaVista(conv.outro, quem, dadosPresenca),
    });
  }

  const fotosD = await Chat.imagensDe("direta", ultimas.filter((u) => u.conv.tipo === "d").map((u) => u.m.id));
  const fotosC = await Chat.imagensDe("empresa", ultimas.filter((u) => u.conv.tipo === "c").map((u) => u.m.id));
  for (const item of itens) {
    const m = item.ultima;
    item.ultimaMensagem = m ? Chat.previa(m, item.ultimaMinha, (item.tipo === "candidatas" ? fotosD : fotosC).get(m.id)) : "Conversa iniciada";
    delete item.ultima;
  }
  itens.sort((a, b) => Number(b.fixada) - Number(a.fixada) || new Date(b.fixadaEm ?? 0) - new Date(a.fixadaEm ?? 0) || new Date(b.ultimaEm) - new Date(a.ultimaEm));

  const solicitacoes = caixa === "solicitacoes" ? itens.length : outrasCaixas.filter((c) => visivelNaCaixa(c, quem, "solicitacoes")).length;
  return { conversas: itens, solicitacoes };
}

/* ------------------------------------------------------------------ abrir uma conversa */

export async function detalhe(conv, quem, { antes, depois } = {}) {
  const pref = await preferencia(conv.ref, quem);
  const Modelo = ModeloMensagem(conv.tipo);
  const pendenteRecebida = conv.tipo === "d" && conv.linha.estado === "pendente" && conv.linha.iniciadaPor !== quem.id;

  // Lida: só depois que a conversa foi aceita (como no Instagram, ver uma solicitação não avisa quem enviou).
  if (!pendenteRecebida) {
    const naoLidas = await Modelo.findAll({ attributes: ["id"], where: { conversaId: conv.id, ...daOutraPessoa(conv, quem), lidaEm: { [Op.is]: null } } });
    if (naoLidas.length) {
      const agora = new Date();
      const ids = naoLidas.map((m) => m.id);
      await Modelo.update({ lidaEm: agora, entregueEm: sequelize.fn("COALESCE", sequelize.col("entregue_em"), agora) }, { where: { id: { [Op.in]: ids } } });
      emitir(conv.outro, "lida", { conversa: conv.ref, ids, em: agora });
    }
    await Notificacao.update(
      { lidaEm: new Date() },
      { where: { tipoConta: quem.tipo, contaId: quem.id, chave: { [Op.in]: [`direta-${conv.id}`, `conversa-${conv.id}`, `solicitacao-${conv.ref}`] }, lidaEm: { [Op.is]: null } } }
    );
  }
  await confirmarEntrega(quem, [conv]);

  const where = { conversaId: conv.id };
  const corte = pref?.ocultaAteId ?? null;
  let linhas;
  let temMais = false;
  if (depois) {
    linhas = await Modelo.findAll({ where: { ...where, id: { [Op.gt]: Math.max(depois, corte ?? 0) } }, order: [["id", "ASC"]], limit: 200 });
  } else {
    const faixa = { ...(antes ? { [Op.lt]: antes } : {}), ...(corte !== null ? { [Op.gt]: corte } : {}) };
    const consulta = await Modelo.findAll({ where: Object.getOwnPropertySymbols(faixa).length ? { ...where, id: faixa } : where, order: [["id", "DESC"]], limit: POR_PAGINA + 1 });
    temMais = consulta.length > POR_PAGINA;
    linhas = consulta.slice(0, POR_PAGINA).reverse();
  }

  const origem = conv.tipo === "d" ? "direta" : "empresa";
  const [pessoa, fotos, compartilhadas, dados, prefOutro, bloqueioD, vaga] = await Promise.all([
    contas([conv.outro]),
    Chat.imagensDe(origem, linhas.map((m) => m.id)),
    Chat.publicacoesCompartilhadas(linhas.map((m) => m.publicacaoRef)),
    mostraAtividade([quem, conv.outro]),
    preferencia(conv.ref, conv.outro),
    conv.tipo === "d" ? Chat.bloqueioEntre(quem.id, conv.outro.id) : null,
    conv.tipo === "c" && conv.linha.candidaturaId ? Candidatura.findByPk(conv.linha.candidaturaId).then((c) => (c ? Vaga.findByPk(c.vagaId) : null)) : null,
  ]);
  const bloqueio = conv.tipo === "d" ? (bloqueioD.euBloqueei ? "eu" : bloqueioD.meBloqueou ? "outra" : null) : pref?.bloqueadaEm ? "eu" : prefOutro?.bloqueadaEm ? "outra" : null;

  return {
    conversa: {
      ref: conv.ref,
      tipo: conv.tipo === "d" ? "candidatas" : "empresa",
      participante: pessoa(conv.outro),
      vaga: vaga?.titulo ?? null,
      candidaturaId: conv.tipo === "c" ? conv.linha.candidaturaId : null,
      estado: conv.tipo === "d" ? conv.linha.estado : "aceita",
      enviadaPorMim: conv.tipo === "d" ? conv.linha.iniciadaPor === quem.id : null,
      bloqueio,
      fixada: Boolean(pref?.fixadaEm),
      silenciada: Boolean(pref?.silenciada),
      tema: pref?.tema ?? "bloom",
      presenca: presencaVista(conv.outro, quem, dados),
    },
    mensagens: linhas.map((m) => mensagemJson(conv, m, quem, fotos.get(m.id), Chat.cartaoPublicacao(m, compartilhadas))),
    temMais,
  };
}

/* ------------------------------------------------------------------ enviar */

async function nomeDe(conta) {
  const linha = conta.tipo === "empresa" ? await Empresa.findByPk(conta.id, { attributes: ["nome"] }) : await Usuaria.findByPk(conta.id, { attributes: ["nome"] });
  return linha?.nome ?? (conta.tipo === "empresa" ? "Uma empresa" : "Uma integrante");
}

const rotaConversa = (conta, ref) => `${conta.tipo === "empresa" ? "/empresa/mensagens" : "/candidata/mensagens"}/${ref}`;

export async function enviar(conv, quem, body) {
  const lida = Chat.lerMensagem(body, LIMITE_TEXTO);
  if (lida.falha) return { status: 400, falha: lida.falha };

  if (conv.tipo === "d") {
    const bloqueio = await Chat.bloqueioEntre(quem.id, conv.outro.id);
    if (bloqueio.euBloqueei) return { status: 403, falha: ["Você bloqueou esta integrante. Desbloqueie para enviar mensagens."] };
    if (bloqueio.meBloqueou) return { status: 403, falha: ["Não é possível enviar mensagens para esta integrante."] };
    if (conv.linha.estado === "recusada") return { status: 403, falha: ["Esta integrante não aceitou a sua solicitação de mensagem."] };
  } else {
    const [minha, dela] = await Promise.all([preferencia(conv.ref, quem), preferencia(conv.ref, conv.outro)]);
    if (minha?.bloqueadaEm) return { status: 403, falha: ["Você bloqueou esta conversa. Desbloqueie para enviar mensagens."] };
    if (dela?.bloqueadaEm) return { status: 403, falha: ["Não é possível enviar mensagens nesta conversa."] };
  }
  const compartilhada = lida.publicacao ? await Chat.publicacoesCompartilhadas([lida.publicacao]) : new Map();
  if (lida.publicacao && !compartilhada.has(lida.publicacao)) return { status: 404, falha: ["Publicação não encontrada.", "publicacao"] };

  // Responder uma solicitação recebida significa aceitá-la (como no Instagram).
  let aceitou = false;
  if (conv.tipo === "d" && conv.linha.estado === "pendente" && conv.linha.iniciadaPor !== quem.id) {
    await conv.linha.update({ estado: "aceita" });
    aceitou = true;
  }

  const online = estaOnline(conv.outro);
  const agora = new Date();
  const [mensagem, imagem] = await sequelize.transaction(async (transaction) => {
    const base = { conversaId: conv.id, texto: lida.texto, publicacaoRef: lida.publicacao, entregueEm: online ? agora : null };
    const m =
      conv.tipo === "d"
        ? await MensagemDireta.create({ ...base, autoraId: quem.id }, { transaction })
        : await Mensagem.create({ ...base, autorTipo: quem.tipo }, { transaction });
    return [m, await Chat.gravarImagem(conv.tipo === "d" ? "direta" : "empresa", m.id, lida.imagem, transaction)];
  });
  await conv.linha.update({ atualizadaEm: agora });

  const cartao = Chat.cartaoPublicacao(mensagem, compartilhada);
  const paraMim = mensagemJson(conv, mensagem, quem, imagem, cartao);
  const paraOutra = mensagemJson(conv, mensagem, conv.outro, imagem, cartao);
  emitir(conv.outro, "mensagem", { conversa: conv.ref, mensagem: paraOutra });
  emitir(quem, "mensagem", { conversa: conv.ref, mensagem: paraMim, propria: true });
  if (aceitou) emitir(conv.outro, "conversa", { conversa: conv.ref, estado: "aceita" });

  // Notificação, a menos que a outra pessoa tenha silenciado a conversa.
  const prefOutra = await preferencia(conv.ref, conv.outro);
  if (!prefOutra?.silenciada) {
    const nome = await nomeDe(quem);
    const solicitacao = conv.tipo === "d" && conv.linha.estado === "pendente";
    await notificar({
      tipoConta: conv.outro.tipo,
      contaId: conv.outro.id,
      tipo: "mensagem",
      texto: solicitacao ? `${nome} quer te enviar uma mensagem` : lida.publicacao && !lida.texto ? `${nome} compartilhou uma publicação com você` : `Nova mensagem de ${nome}`,
      link: solicitacao ? "/candidata/mensagens?aba=solicitacoes" : rotaConversa(conv.outro, conv.ref),
      chave: solicitacao ? `solicitacao-${conv.ref}` : conv.tipo === "d" ? `direta-${conv.id}` : `conversa-${conv.id}`,
    });
  }
  return { mensagem: paraMim };
}

export async function apagarMensagem(conv, quem, mensagemId) {
  const Modelo = ModeloMensagem(conv.tipo);
  const m = await Modelo.findOne({ where: { id: mensagemId, conversaId: conv.id } });
  if (!m) return { status: 404, falha: ["Mensagem não encontrada."] };
  if (!minhaMensagem(conv, m, quem)) return { status: 403, falha: ["Você só pode apagar as suas mensagens."] };
  if (!m.apagadaEm) {
    await sequelize.transaction(async (transaction) => {
      await Chat.apagarImagens(conv.tipo === "d" ? "direta" : "empresa", [m.id], transaction);
      await m.update({ texto: "", apagadaEm: new Date() }, { transaction });
    });
    emitir(conv.outro, "apagada", { conversa: conv.ref, id: m.id });
  }
  return { mensagem: mensagemJson(conv, m, quem) };
}

/* ------------------------------------------------------------------ abrir conversa com candidata */

/** Abre (ou reaproveita) a conversa com outra candidata. Nova conversa vira solicitação, a menos que ela siga você. */
export async function abrirComCandidata(quem, outraId) {
  if (quem.tipo === "empresa") return abrirDaEmpresa(quem, outraId);
  if (quem.tipo !== "usuaria") return { status: 403, falha: ["Conta sem acesso às mensagens."] };
  if (!outraId || !(await Usuaria.findByPk(outraId))) return { status: 404, falha: ["Integrante não encontrada."] };
  if (outraId === quem.id) return { status: 400, falha: ["Você não pode conversar com você mesma."] };
  const [usuariaA, usuariaB] = [Math.min(quem.id, outraId), Math.max(quem.id, outraId)];
  const existente = await ConversaDireta.findOne({ where: { usuariaA, usuariaB } });
  if (existente) {
    // Quem recusou e agora quer conversar reabre a conversa como aceita.
    if (existente.estado === "recusada" && existente.iniciadaPor !== quem.id) await existente.update({ estado: "aceita" });
    return { conversa: { ref: `d${existente.id}`, id: existente.id } };
  }
  if ((await perfisOcultos()).has(outraId)) return { status: 404, falha: ["Integrante não encontrada."] };
  const bloqueio = await Chat.bloqueioEntre(quem.id, outraId);
  if (bloqueio.euBloqueei) return { status: 403, falha: ["Você bloqueou esta integrante. Desbloqueie para conversar."] };
  if (bloqueio.meBloqueou) return { status: 403, falha: ["Não é possível conversar com esta integrante."] };
  const segueVoce = await Conexao.count({ where: { seguidoraId: outraId, seguidaId: quem.id } });
  try {
    const c = await ConversaDireta.create({ usuariaA, usuariaB, estado: segueVoce ? "aceita" : "pendente", iniciadaPor: quem.id });
    return { conversa: { ref: `d${c.id}`, id: c.id }, criada: true };
  } catch (e) {
    if (e.name !== "SequelizeUniqueConstraintError") throw e;
    const c = await ConversaDireta.findOne({ where: { usuariaA, usuariaB } });
    return { conversa: { ref: `d${c.id}`, id: c.id } };
  }
}

/**
 * Empresa abre (ou reaproveita) a conversa com uma candidata.
 * Reaproveita a conversa mais recente entre as duas; se não houver, cria uma sem candidatura.
 * Só vale para candidatas com perfil público e conta ativa.
 */
async function abrirDaEmpresa(quem, usuariaId) {
  const conta = usuariaId && (await Usuaria.findByPk(usuariaId));
  if (!conta || conta.suspensaEm || (await perfisOcultos()).has(usuariaId)) return { status: 404, falha: ["Candidata não encontrada."] };
  const existente = await Conversa.findOne({ where: { empresaId: quem.id, usuariaId }, order: [["atualizadaEm", "DESC"]] });
  if (existente) return { conversa: { ref: `c${existente.id}`, id: existente.id } };
  const c = await Conversa.create({ empresaId: quem.id, usuariaId, candidaturaId: null });
  return { conversa: { ref: `c${c.id}`, id: c.id }, criada: true };
}

/* ------------------------------------------------------------------ solicitações e gerenciamento */

export async function responderSolicitacao(conv, quem, acao) {
  if (conv.tipo !== "d" || conv.linha.estado !== "pendente" || conv.linha.iniciadaPor === quem.id) {
    return { status: 400, falha: ["Não há solicitação para responder nesta conversa."] };
  }
  if (acao === "aceitar") {
    await conv.linha.update({ estado: "aceita" });
    emitir(conv.outro, "conversa", { conversa: conv.ref, estado: "aceita" });
    return { estado: "aceita" };
  }
  await conv.linha.update({ estado: "recusada" });
  await salvarPreferencia(conv.ref, quem, await marcoDeOcultacao(conv));
  return { estado: "recusada" };
}

export async function atualizarPreferencias(conv, quem, body = {}) {
  const mudancas = {};
  if (body.fixada !== undefined) mudancas.fixadaEm = body.fixada ? new Date() : null;
  if (body.silenciada !== undefined) mudancas.silenciada = Boolean(body.silenciada);
  if (body.tema !== undefined) {
    if (!TEMAS.includes(body.tema)) return { status: 400, falha: ["Tema inválido.", "tema"] };
    mudancas.tema = body.tema;
  }
  const p = await salvarPreferencia(conv.ref, quem, mudancas);
  if (mudancas.tema) emitir(quem, "conversa", { conversa: conv.ref, tema: p.tema });
  return { fixada: Boolean(p.fixadaEm), silenciada: Boolean(p.silenciada), tema: p.tema ?? "bloom" };
}

/** Exclui a conversa só da caixa de quem pediu. A outra pessoa continua com todo o histórico. */
async function marcoDeOcultacao(conv) {
  const ultima = await ModeloMensagem(conv.tipo).findOne({ attributes: ["id"], where: { conversaId: conv.id }, order: [["id", "DESC"]] });
  return { ocultaAte: new Date(), ocultaAteId: ultima?.id ?? 0, fixadaEm: null };
}

export async function ocultar(conv, quem) {
  await salvarPreferencia(conv.ref, quem, await marcoDeOcultacao(conv));
  return { ok: true };
}

export async function definirBloqueio(conv, quem, bloquear) {
  if (conv.tipo === "d") {
    if (bloquear) await Bloqueio.findOrCreate({ where: { usuariaId: quem.id, bloqueadaId: conv.outro.id } });
    else await Bloqueio.destroy({ where: { usuariaId: quem.id, bloqueadaId: conv.outro.id } });
    if (bloquear && conv.linha.estado === "pendente" && conv.linha.iniciadaPor !== quem.id) await conv.linha.update({ estado: "recusada" });
    const b = await Chat.bloqueioEntre(quem.id, conv.outro.id);
    return { bloqueio: b.euBloqueei ? "eu" : b.meBloqueou ? "outra" : null };
  }
  await salvarPreferencia(conv.ref, quem, { bloqueadaEm: bloquear ? new Date() : null });
  const dela = await preferencia(conv.ref, conv.outro);
  return { bloqueio: bloquear ? "eu" : dela?.bloqueadaEm ? "outra" : null };
}

export function digitando(conv, quem) {
  emitir(conv.outro, "digitando", { conversa: conv.ref, conta: quem });
}

/** Ao conectar ao tempo real, as mensagens recebidas viram "entregues". */
export async function aoConectar(quem) {
  const convs = [];
  if (quem.tipo === "usuaria") {
    for (const c of await ConversaDireta.findAll({ where: { [Op.or]: [{ usuariaA: quem.id }, { usuariaB: quem.id }] } })) {
      convs.push({ tipo: "d", id: c.id, ref: `d${c.id}`, linha: c, outro: { tipo: "usuaria", id: c.usuariaA === quem.id ? c.usuariaB : c.usuariaA } });
    }
  }
  for (const c of await Conversa.findAll({ where: quem.tipo === "empresa" ? { empresaId: quem.id } : { usuariaId: quem.id } })) {
    convs.push({ tipo: "c", id: c.id, ref: `c${c.id}`, linha: c, outro: quem.tipo === "usuaria" ? { tipo: "empresa", id: c.empresaId } : { tipo: "usuaria", id: c.usuariaId } });
  }
  await confirmarEntrega(quem, convs);
}

/** Conversas a limpar quando uma conta é excluída (preferências desta conta). */
export async function limparPreferenciasDaConta(conta, transaction) {
  await ConversaPreferencia.destroy({ where: { contaTipo: conta.tipo, contaId: conta.id }, transaction });
  await Presenca.destroy({ where: { contaTipo: conta.tipo, contaId: conta.id }, transaction });
}
