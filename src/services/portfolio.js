import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { Habilidade, PerfilHabilidade, PerfilUsuaria, Projeto } from "../models/Candidata.js";
import { PerfilComunidade } from "../models/Comunidade.js";
import { imagensDe } from "../models/Imagem.js";
import { Usuaria } from "../models/index.js";
import { ProjetoAtividade, ProjetoParticipante } from "../models/Portfolio.js";
import { ComentarioConta, PublicacaoSalva, Reacao } from "../models/Social.js";
import { notificar } from "./notificacoes.js";
import { perfisOcultos } from "./privacidade.js";
import { compartilhamentos, limparInteracoes } from "./social.js";

/*
 * Portfólio de projetos (inspirado na organização de repositórios do GitHub).
 * Um projeto tem uma criadora (PROJETO_CANDIDATA.id_usuario) e pode ter colaboradoras
 * (PROJETO_PARTICIPANTE com status "ativa"). Curtidas, comentários, salvos e compartilhamentos
 * usam a mesma rede social das publicações, com a referência "p<id>".
 */

export const CATEGORIAS = [
  "Web",
  "Mobile",
  "Dados",
  "Inteligência artificial",
  "UX/UI",
  "DevOps e nuvem",
  "Segurança",
  "Jogos",
  "Acadêmico",
  "Open source",
  "Outro",
];
const LIMITE_CAPA = 400 * 1024;
const LIMITE_PROJETOS = 30;
const texto = (v) => (typeof v === "string" ? v.trim() : "");
const ref = (id) => `p${id}`;

/* ------------------------------------------------------------------ validação */

class Falha extends Error {
  constructor(mensagem, campo, status = 400) {
    super(mensagem);
    this.campo = campo;
    this.status = status;
  }
}

// Nas listagens a capa (texto grande) não é lida: só se ela existe.
const SEM_CAPA = { exclude: ["imagem"], include: [[sequelize.literal("(imagem IS NOT NULL AND imagem <> '')"), "temCapa"]] };
const temCapa = (p) => Boolean(p.imagem) || Boolean(Number(p.get?.("temCapa") ?? 0));

function curto(valor, max, campo, rotulo, obrigatorio = false) {
  const v = texto(valor);
  if (obrigatorio && !v) throw new Falha(`Informe ${rotulo}.`, campo);
  if (v.length > max) throw new Falha(`${rotulo[0].toUpperCase()}${rotulo.slice(1)} pode ter até ${max} caracteres.`, campo);
  return v;
}

function endereco(valor, campo) {
  const v = texto(valor);
  if (!v) return "";
  if (v.length > 255) throw new Falha("O link pode ter até 255 caracteres.", campo);
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) throw new Error();
    return url.href;
  } catch {
    throw new Falha("Informe um link válido (por exemplo, https://github.com/voce/projeto).", campo);
  }
}

function mes(valor, campo) {
  const v = texto(valor);
  if (!v) return "";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) throw new Falha("Use o formato ano-mês.", campo);
  return v;
}

/** Lê os dados do formulário. `imagem` undefined mantém a capa atual; "" ou null remove. */
export function lerProjeto(b = {}) {
  let imagem;
  if (b.imagem === null || b.imagem === "") imagem = null;
  else if (typeof b.imagem === "string") {
    const partes = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(b.imagem);
    if (!partes) throw new Falha("A capa deve ser JPG, PNG ou WebP.", "imagem");
    if (Buffer.from(partes[2], "base64").length > LIMITE_CAPA) throw new Falha("A capa deve ter até 400 KB.", "imagem");
    imagem = b.imagem;
  }
  const categoria = texto(b.categoria);
  if (categoria && !CATEGORIAS.includes(categoria)) throw new Falha("Escolha uma categoria da lista.", "categoria");
  const tecnologias = (Array.isArray(b.tecnologias) ? b.tecnologias : []).map(texto).filter(Boolean);
  if (tecnologias.length > 15) throw new Falha("Use até 15 tecnologias.", "tecnologias");
  if (tecnologias.some((t) => t.length > 40)) throw new Falha("Cada tecnologia pode ter até 40 caracteres.", "tecnologias");
  const inicio = mes(b.inicio, "inicio");
  const fim = mes(b.fim, "fim");
  if (inicio && fim && fim < inicio) throw new Falha("O fim não pode ser antes do início.", "fim");
  const l = b.links ?? {};
  const outros = (Array.isArray(l.outros) ? l.outros : []).filter((o) => texto(o?.url));
  if (outros.length > 5) throw new Falha("Adicione até 5 outros links.", "links");
  const documentacao = typeof b.documentacao === "string" ? b.documentacao.replace(/\r\n/g, "\n").trim() : "";
  if (documentacao.length > 20000) throw new Falha("A documentação pode ter até 20 000 caracteres.", "documentacao");

  return {
    nome: curto(b.nome, 100, "nome", "o nome do projeto", true),
    descricao: curto(b.descricao, 1000, "descricao", "a descrição") || null,
    objetivo: curto(b.objetivo, 500, "objetivo", "o objetivo") || null,
    categoria: categoria || null,
    tecnologias: [...new Set(tecnologias)],
    repositorio: endereco(b.repositorio, "repositorio") || null,
    demo: endereco(b.demo, "demo") || null,
    links: {
      site: endereco(l.site, "site") || "",
      documentacao: endereco(l.documentacao, "linkDocumentacao") || "",
      outros: outros.map((o, i) => ({ rotulo: curto(o.rotulo, 40, `outros-${i}`, "o nome do link") || "Link", url: endereco(o.url, `outros-${i}`) })),
    },
    documentacao: documentacao || null,
    inicio: inicio || null,
    fim: fim || null,
    ...(imagem !== undefined ? { imagem } : {}),
  };
}

export { Falha };

/* ------------------------------------------------------------------ montagem */

async function pessoas(ids) {
  const unicos = [...new Set(ids)];
  if (!unicos.length) return new Map();
  const [contas, perfis, imagens] = await Promise.all([
    Usuaria.findAll({ attributes: ["id", "nome"], where: { id: { [Op.in]: unicos } } }),
    PerfilComunidade.findAll({ attributes: ["usuariaId", "area"], where: { usuariaId: { [Op.in]: unicos } } }),
    imagensDe("usuaria", unicos),
  ]);
  const area = new Map(perfis.map((p) => [p.usuariaId, p.area]));
  return new Map(contas.map((c) => [c.id, { id: c.id, nome: c.nome, area: area.get(c.id) ?? "", foto: imagens.get(c.id)?.foto ?? null }]));
}

const versao = (p) => new Date(p.atualizadoEm ?? p.criadoEm).getTime();

/** Monta a lista de projetos com autora, colaboradoras e números de interação. */
export async function montar(linhas, quem, { completo = false } = {}) {
  if (!linhas.length) return [];
  const ids = linhas.map((p) => p.id);
  const refs = ids.map(ref);
  const [participantes, reacoes, comentarios, salvos, envios] = await Promise.all([
    ProjetoParticipante.findAll({ where: { projetoId: { [Op.in]: ids } }, order: [["respondidoEm", "ASC"], ["id", "ASC"]] }),
    Reacao.findAll({ attributes: ["ref", "contaTipo", "contaId"], where: { ref: { [Op.in]: refs } } }),
    ComentarioConta.findAll({ attributes: ["ref"], where: { ref: { [Op.in]: refs } } }),
    PublicacaoSalva.findAll({ attributes: ["ref", "contaTipo", "contaId"], where: { ref: { [Op.in]: refs } } }),
    compartilhamentos(refs),
  ]);
  const gente = await pessoas([...linhas.map((p) => p.usuariaId), ...participantes.map((p) => p.usuariaId)]);
  const sou = (r) => r.contaTipo === quem?.tipo && r.contaId === quem?.id;

  return linhas.map((p) => {
    const daqui = participantes.filter((x) => x.projetoId === p.id);
    const ativas = daqui.filter((x) => x.status === "ativa");
    const meu = quem?.tipo === "usuaria" ? daqui.find((x) => x.usuariaId === quem.id) : null;
    const criadora = quem?.tipo === "usuaria" && p.usuariaId === quem.id;
    const relacao = criadora ? "criadora" : meu?.status === "ativa" ? "colaboradora" : meu?.status ?? null;
    const curtidas = reacoes.filter((r) => r.ref === ref(p.id));
    const salvas = salvos.filter((s) => s.ref === ref(p.id));
    const links = p.links ?? {};
    const item = {
      id: p.id,
      ref: ref(p.id),
      nome: p.nome,
      descricao: p.descricao ?? "",
      objetivo: p.objetivo ?? "",
      categoria: p.categoria ?? "",
      tecnologias: p.tecnologias ?? [],
      capa: temCapa(p) ? `/projetos/${p.id}/capa?v=${versao(p)}` : null,
      links: { repositorio: p.repositorio ?? "", demo: p.demo ?? "", site: links.site ?? "", documentacao: links.documentacao ?? "", outros: links.outros ?? [] },
      inicio: p.inicio ?? "",
      fim: p.fim ?? "",
      criadoEm: p.criadoEm,
      atualizadoEm: p.atualizadoEm ?? p.criadoEm,
      autora: gente.get(p.usuariaId) ?? { id: p.usuariaId, nome: "Conta removida", area: "", foto: null },
      colaboradoras: ativas.map((x) => ({ ...(gente.get(x.usuariaId) ?? { id: x.usuariaId, nome: "Conta removida" }), contribuicao: x.contribuicao ?? "", desde: x.respondidoEm ?? x.criadoEm })),
      curtidas: curtidas.length,
      curtiu: curtidas.some(sou),
      comentarios: comentarios.filter((c) => c.ref === ref(p.id)).length,
      salvos: salvas.length,
      salvo: salvas.some(sou),
      compartilhamentos: envios.get(ref(p.id)) ?? 0,
      relacao,
      podeEditar: relacao === "criadora" || relacao === "colaboradora",
      podeGerenciar: relacao === "criadora",
    };
    if (completo) {
      item.documentacao = p.documentacao ?? "";
      item.minhaContribuicao = meu?.contribuicao ?? "";
      if (criadora) {
        item.pendentes = daqui
          .filter((x) => x.status === "convidada" || x.status === "solicitada")
          .map((x) => ({ ...(gente.get(x.usuariaId) ?? { id: x.usuariaId, nome: "Conta removida" }), status: x.status, mensagem: x.mensagem ?? "", em: x.criadoEm }));
      }
    }
    return item;
  });
}

/* ------------------------------------------------------------------ visibilidade */

async function visiveis(quem) {
  const ocultos = await perfisOcultos();
  return (p) => !ocultos.has(p.usuariaId) || (quem?.tipo === "usuaria" && quem.id === p.usuariaId);
}

export async function carregar(id, quem) {
  const p = Number.isInteger(id) && id > 0 ? await Projeto.findByPk(id) : null;
  if (!p) return null;
  const pode = await visiveis(quem);
  if (pode(p)) return p;
  // Colaboradoras continuam vendo o projeto mesmo se a criadora ocultar o perfil.
  if (quem?.tipo === "usuaria" && (await ProjetoParticipante.count({ where: { projetoId: p.id, usuariaId: quem.id, status: "ativa" } }))) return p;
  return null;
}

/* ------------------------------------------------------------------ explorar */

const pontuacao = (p) => p.curtidas * 3 + p.comentarios * 2 + p.compartilhamentos * 2 + p.salvos;

export async function explorar(quem, { busca = "", tecnologia = "", categoria = "", ordem = "recentes", autora, salvos = false, pagina = 1, porPagina = 24 }) {
  const where = {};
  if (categoria) where.categoria = categoria;
  if (autora) {
    const comoParticipante = await ProjetoParticipante.findAll({ attributes: ["projetoId"], where: { usuariaId: autora, status: "ativa" } });
    where[Op.or] = [{ usuariaId: autora }, { id: { [Op.in]: [0, ...comoParticipante.map((x) => x.projetoId)] } }];
  }
  if (salvos) {
    const meus = await PublicacaoSalva.findAll({ attributes: ["ref"], where: { contaTipo: quem.tipo, contaId: quem.id, ref: { [Op.like]: "p%" } } });
    where.id = { [Op.in]: [0, ...meus.map((s) => Number(s.ref.slice(1)))] };
  }
  const pode = await visiveis(quem);
  const linhas = (await Projeto.findAll({ attributes: SEM_CAPA, where, order: [["criadoEm", "DESC"], ["id", "DESC"]], limit: 500 })).filter(pode);

  const termo = texto(busca).toLowerCase();
  const tec = texto(tecnologia).toLowerCase();
  let lista = await montar(linhas, quem);
  if (termo) lista = lista.filter((p) => `${p.nome} ${p.descricao} ${p.objetivo} ${p.categoria} ${p.tecnologias.join(" ")} ${p.autora.nome}`.toLowerCase().includes(termo));
  if (tec) lista = lista.filter((p) => p.tecnologias.some((t) => t.toLowerCase() === tec));

  // Facetas para os filtros (calculadas sobre os projetos visíveis, sem filtro de tecnologia/categoria).
  const tecnologias = new Map();
  const categorias = new Map();
  for (const p of lista) {
    for (const t of p.tecnologias) tecnologias.set(t, (tecnologias.get(t) ?? 0) + 1);
    if (p.categoria) categorias.set(p.categoria, (categorias.get(p.categoria) ?? 0) + 1);
  }

  if (ordem === "populares") lista = [...lista].sort((a, b) => b.curtidas - a.curtidas || pontuacao(b) - pontuacao(a));
  if (ordem === "atualizados") lista = [...lista].sort((a, b) => new Date(b.atualizadoEm) - new Date(a.atualizadoEm));
  if (ordem === "nome") lista = [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const destaque = [...lista]
    .filter((p) => pontuacao(p) > 0)
    .sort((a, b) => pontuacao(b) - pontuacao(a))
    .slice(0, 3);

  const inicio = (pagina - 1) * porPagina;
  return {
    projetos: lista.slice(inicio, inicio + porPagina),
    total: lista.length,
    temMais: lista.length > inicio + porPagina,
    destaque,
    facetas: {
      tecnologias: [...tecnologias.entries()].map(([nome, total]) => ({ nome, total })).sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR")).slice(0, 24),
      categorias: CATEGORIAS.map((nome) => ({ nome, total: categorias.get(nome) ?? 0 })),
    },
  };
}

/* ------------------------------------------------------------------ atividade */

export async function registrar(projetoId, usuariaId, tipo, detalhe = null, transaction) {
  await ProjetoAtividade.create({ projetoId, usuariaId, tipo, detalhe: detalhe?.slice(0, 200) ?? null }, { transaction });
}

async function atividadeRecente(where, limite = 20) {
  const linhas = await ProjetoAtividade.findAll({ where, order: [["criadoEm", "DESC"], ["id", "DESC"]], limit: limite });
  const [gente, projetos] = await Promise.all([
    pessoas(linhas.map((l) => l.usuariaId)),
    Projeto.findAll({ attributes: ["id", "nome"], where: { id: { [Op.in]: [0, ...linhas.map((l) => l.projetoId)] } } }),
  ]);
  const nome = new Map(projetos.map((p) => [p.id, p.nome]));
  return linhas.map((l) => ({ id: l.id, tipo: l.tipo, detalhe: l.detalhe ?? "", em: l.criadoEm, pessoa: gente.get(l.usuariaId) ?? null, projeto: { id: l.projetoId, nome: nome.get(l.projetoId) ?? "Projeto" } }));
}

/** Contribuições por dia no último ano: só registros reais (atividades e datas de criação dos projetos). */
async function contribuicoes(usuariaId, projetosCriados) {
  const desde = new Date(Date.now() - 371 * 24 * 60 * 60 * 1000);
  const linhas = await sequelize.query(
    `SELECT DATE_FORMAT(criado_em, '%Y-%m-%d') AS dia, COUNT(*) AS total, SUM(tipo = 'criou') AS criacoes
       FROM PROJETO_ATIVIDADE WHERE id_usuario = :id AND criado_em >= :desde GROUP BY dia`,
    { replacements: { id: usuariaId, desde }, type: QueryTypes.SELECT }
  );
  const mapa = new Map(linhas.map((l) => [l.dia, Number(l.total)]));
  // Projetos criados antes do histórico existir: a data de criação também é uma contribuição real.
  const comRegistro = new Set(
    (await ProjetoAtividade.findAll({ attributes: ["projetoId"], where: { usuariaId, tipo: "criou" } })).map((a) => a.projetoId)
  );
  for (const p of projetosCriados) {
    if (comRegistro.has(p.id) || new Date(p.criadoEm) < desde) continue;
    const dia = new Date(p.criadoEm).toLocaleDateString("sv-SE");
    mapa.set(dia, (mapa.get(dia) ?? 0) + 1);
  }
  return [...mapa.entries()].map(([dia, total]) => ({ dia, total })).sort((a, b) => a.dia.localeCompare(b.dia));
}

/* ------------------------------------------------------------------ portfólio de uma pessoa */

export async function portfolio(usuariaId, quem) {
  const conta = await Usuaria.findByPk(usuariaId, { attributes: ["id", "nome"] });
  if (!conta) return null;
  const souEu = quem?.tipo === "usuaria" && quem.id === usuariaId;
  if (!souEu && (await perfisOcultos()).has(usuariaId)) return null;

  const [criados, participacoes, gente, comunidade] = await Promise.all([
    Projeto.findAll({ attributes: SEM_CAPA, where: { usuariaId }, order: [["criadoEm", "DESC"], ["id", "DESC"]] }),
    ProjetoParticipante.findAll({ where: { usuariaId, status: "ativa" } }),
    pessoas([usuariaId]),
    PerfilComunidade.findOne({ where: { usuariaId } }),
  ]);
  const colaborativos = participacoes.length ? await Projeto.findAll({ attributes: SEM_CAPA, where: { id: { [Op.in]: participacoes.map((x) => x.projetoId) } } }) : [];
  const pode = await visiveis(quem);
  const [meus, deOutras] = await Promise.all([montar(criados, quem), montar(colaborativos.filter(pode), quem)]);

  // Competências do perfil: aparecem para a própria candidata e para empresas (como na página de talento).
  let competencias = [];
  if (souEu || quem?.tipo === "empresa") {
    const perfil = await PerfilUsuaria.findOne({ attributes: ["id"], where: { usuariaId } });
    if (perfil) {
      const ligacoes = await PerfilHabilidade.findAll({ where: { perfilId: perfil.id } });
      competencias = (await Habilidade.findAll({ where: { id: { [Op.in]: [0, ...ligacoes.map((l) => l.habilidadeId)] } } })).map((h) => h.nome);
    }
  }

  return {
    pessoa: { ...(gente.get(usuariaId) ?? { id: usuariaId, nome: conta.nome }), bio: comunidade?.bio ?? "", interesses: (comunidade?.interesses ?? "").split(",").map((i) => i.trim()).filter(Boolean) },
    souEu,
    projetos: meus,
    colaboracoes: deOutras.map((p) => ({ ...p, minhaContribuicao: participacoes.find((x) => x.projetoId === p.id)?.contribuicao ?? "" })),
    competencias,
    contribuicoes: await contribuicoes(usuariaId, criados),
    atividade: await atividadeRecente({ usuariaId }, 15),
  };
}

/* ------------------------------------------------------------------ detalhe */

export async function detalhe(p, quem) {
  const [item] = await montar([p], quem, { completo: true });
  item.atividade = await atividadeRecente({ projetoId: p.id }, 20);
  return item;
}

/* ------------------------------------------------------------------ criar, editar, excluir */

export async function criar(quem, dados) {
  if ((await Projeto.count({ where: { usuariaId: quem.id } })) >= LIMITE_PROJETOS) throw new Falha(`Você já tem ${LIMITE_PROJETOS} projetos. Exclua um para adicionar outro.`);
  return sequelize.transaction(async (transaction) => {
    const p = await Projeto.create({ ...dados, usuariaId: quem.id, atualizadoEm: new Date() }, { transaction });
    await registrar(p.id, quem.id, "criou", p.nome, transaction);
    return p;
  });
}

export async function editar(p, quem, dados) {
  await sequelize.transaction(async (transaction) => {
    await p.update({ ...dados, atualizadoEm: new Date() }, { transaction });
    await registrar(p.id, quem.id, "editou", p.nome, transaction);
  });
  return p;
}

export async function excluir(p) {
  await sequelize.transaction(async (transaction) => {
    await limparInteracoes([ref(p.id)], transaction);
    await ProjetoParticipante.destroy({ where: { projetoId: p.id }, transaction });
    await ProjetoAtividade.destroy({ where: { projetoId: p.id }, transaction });
    await p.destroy({ transaction });
  });
}

/* ------------------------------------------------------------------ colaboração */

async function nome(id) {
  return (await Usuaria.findByPk(id, { attributes: ["nome"] }))?.nome ?? "Uma integrante";
}

const link = (p) => `/candidata/projetos/${p.id}`;

export async function relacaoDe(p, usuariaId) {
  if (p.usuariaId === usuariaId) return { status: "criadora" };
  return ProjetoParticipante.findOne({ where: { projetoId: p.id, usuariaId } });
}

/** "Quero colaborar": pedido que a criadora aceita ou recusa. */
export async function pedirParaColaborar(p, quem, mensagem) {
  if (p.usuariaId === quem.id) throw new Falha("Você é a criadora deste projeto.");
  const atual = await ProjetoParticipante.findOne({ where: { projetoId: p.id, usuariaId: quem.id } });
  if (atual?.status === "ativa") throw new Falha("Você já colabora neste projeto.");
  if (atual?.status === "solicitada") throw new Falha("Seu pedido já foi enviado. Aguarde a resposta da criadora.");
  if (atual?.status === "convidada") {
    // Já havia um convite: querer colaborar é aceitar.
    return responder(p, quem.id, quem, "aceitar");
  }
  const msg = texto(mensagem).slice(0, 300) || null;
  if (atual) await atual.update({ status: "solicitada", mensagem: msg, criadoEm: new Date(), respondidoEm: null });
  else await ProjetoParticipante.create({ projetoId: p.id, usuariaId: quem.id, status: "solicitada", mensagem: msg });
  await notificar({
    tipoConta: "usuaria",
    contaId: p.usuariaId,
    tipo: "projeto",
    texto: `${await nome(quem.id)} quer colaborar no projeto ${p.nome}.`,
    link: `${link(p)}?aba=participantes`,
    chave: `projeto-pedido-${p.id}-${quem.id}`,
  });
  return { relacao: "solicitada" };
}

export async function convidar(p, quem, usuariaId, mensagem) {
  if (p.usuariaId !== quem.id) throw new Falha("Só a criadora pode convidar pessoas.", null, 403);
  if (!usuariaId || usuariaId === quem.id) throw new Falha("Escolha outra integrante para convidar.");
  if (!(await Usuaria.findByPk(usuariaId)) || (await perfisOcultos()).has(usuariaId)) throw new Falha("Integrante não encontrada.");
  const atual = await ProjetoParticipante.findOne({ where: { projetoId: p.id, usuariaId } });
  if (atual?.status === "ativa") throw new Falha("Ela já colabora neste projeto.");
  if (atual?.status === "convidada") throw new Falha("O convite já foi enviado.");
  if (atual?.status === "solicitada") {
    // Ela já tinha pedido para colaborar: convidar é aceitar o pedido.
    return responder(p, usuariaId, quem, "aceitar");
  }
  const msg = texto(mensagem).slice(0, 300) || null;
  if (atual) await atual.update({ status: "convidada", mensagem: msg, criadoEm: new Date(), respondidoEm: null });
  else await ProjetoParticipante.create({ projetoId: p.id, usuariaId, status: "convidada", mensagem: msg });
  await notificar({
    tipoConta: "usuaria",
    contaId: usuariaId,
    tipo: "projeto",
    texto: `${await nome(quem.id)} convidou você para colaborar no projeto ${p.nome}.`,
    link: link(p),
    chave: `projeto-convite-${p.id}`,
  });
  return { status: "convidada" };
}

/**
 * Aceitar ou recusar. Pedido ("solicitada") quem responde é a criadora; convite ("convidada")
 * quem responde é a convidada.
 */
export async function responder(p, usuariaId, quem, acao) {
  const linha = await ProjetoParticipante.findOne({ where: { projetoId: p.id, usuariaId } });
  if (!linha || !["solicitada", "convidada"].includes(linha.status)) throw new Falha("Não há convite ou pedido para responder.");
  const pode = (linha.status === "solicitada" && quem.id === p.usuariaId) || (linha.status === "convidada" && quem.id === usuariaId);
  if (!pode) throw new Falha("Você não pode responder a este convite ou pedido.", null, 403);
  const aceitar = acao === "aceitar";
  const eraPedido = linha.status === "solicitada";
  await sequelize.transaction(async (transaction) => {
    await linha.update({ status: aceitar ? "ativa" : "recusada", respondidoEm: new Date() }, { transaction });
    if (aceitar) await registrar(p.id, usuariaId, "entrou", p.nome, transaction);
  });
  const avisar = eraPedido ? usuariaId : p.usuariaId;
  const quemRespondeu = await nome(quem.id);
  await notificar({
    tipoConta: "usuaria",
    contaId: avisar,
    tipo: "projeto",
    texto: eraPedido
      ? aceitar
        ? `${quemRespondeu} aceitou seu pedido para colaborar em ${p.nome}.`
        : `Seu pedido para colaborar em ${p.nome} não foi aceito desta vez.`
      : aceitar
        ? `${quemRespondeu} aceitou o convite para colaborar em ${p.nome}.`
        : `${quemRespondeu} recusou o convite para colaborar em ${p.nome}.`,
    link: link(p),
    chave: `projeto-resposta-${p.id}-${usuariaId}`,
  });
  return { relacao: aceitar ? "colaboradora" : "recusada", status: aceitar ? "ativa" : "recusada" };
}

/** A criadora remove alguém, ou a própria pessoa sai / cancela o pedido. */
export async function remover(p, usuariaId, quem) {
  if (quem.id !== p.usuariaId && quem.id !== usuariaId) throw new Falha("Só a criadora pode remover outras pessoas.", null, 403);
  if (usuariaId === p.usuariaId) throw new Falha("A criadora não pode sair do próprio projeto.");
  const linha = await ProjetoParticipante.findOne({ where: { projetoId: p.id, usuariaId } });
  if (!linha) throw new Falha("Essa pessoa não participa do projeto.");
  await linha.destroy();
  if (quem.id === p.usuariaId && linha.status === "ativa") {
    await notificar({ tipoConta: "usuaria", contaId: usuariaId, tipo: "projeto", texto: `Você não faz mais parte do projeto ${p.nome}.`, link: link(p) });
  }
  return { ok: true };
}

export async function definirContribuicao(p, usuariaId, quem, contribuicao) {
  if (quem.id !== p.usuariaId && quem.id !== usuariaId) throw new Falha("Você só pode editar a sua contribuição.", null, 403);
  const linha = await ProjetoParticipante.findOne({ where: { projetoId: p.id, usuariaId, status: "ativa" } });
  if (!linha) throw new Falha("Essa pessoa não colabora no projeto.");
  const valor = texto(contribuicao);
  if (valor.length > 300) throw new Falha("Descreva a contribuição em até 300 caracteres.", "contribuicao");
  await linha.update({ contribuicao: valor || null });
  if (valor) await registrar(p.id, usuariaId, "contribuiu", valor);
  return { contribuicao: valor };
}

/** Painel de colaboração da candidata: convites recebidos, pedidos recebidos e pedidos enviados. */
export async function painel(quem) {
  const meus = await Projeto.findAll({ attributes: ["id", "nome"], where: { usuariaId: quem.id } });
  const [convites, enviados, recebidos] = await Promise.all([
    ProjetoParticipante.findAll({ where: { usuariaId: quem.id, status: "convidada" }, order: [["criadoEm", "DESC"]] }),
    ProjetoParticipante.findAll({ where: { usuariaId: quem.id, status: "solicitada" }, order: [["criadoEm", "DESC"]] }),
    meus.length ? ProjetoParticipante.findAll({ where: { projetoId: { [Op.in]: meus.map((p) => p.id) }, status: "solicitada" }, order: [["criadoEm", "DESC"]] }) : [],
  ]);
  const projetos = await Projeto.findAll({ attributes: SEM_CAPA, where: { id: { [Op.in]: [0, ...convites.map((c) => c.projetoId), ...enviados.map((c) => c.projetoId), ...recebidos.map((c) => c.projetoId)] } } });
  const montados = new Map((await montar(projetos, quem)).map((p) => [p.id, p]));
  const gente = await pessoas(recebidos.map((r) => r.usuariaId));
  const item = (x, extra = {}) => ({ projeto: montados.get(x.projetoId), mensagem: x.mensagem ?? "", em: x.criadoEm, ...extra });
  return {
    convites: convites.filter((x) => montados.has(x.projetoId)).map((x) => item(x)),
    enviados: enviados.filter((x) => montados.has(x.projetoId)).map((x) => item(x)),
    recebidos: recebidos.filter((x) => montados.has(x.projetoId)).map((x) => item(x, { pessoa: gente.get(x.usuariaId) })),
  };
}

/** Ao excluir uma conta: sai dos projetos de outras pessoas. */
export async function limparDaConta(usuariaId, transaction) {
  await ProjetoParticipante.destroy({ where: { usuariaId }, transaction });
  await ProjetoAtividade.destroy({ where: { usuariaId }, transaction });
}
