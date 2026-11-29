import { Op, QueryTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { empresasDas, totaisCandidaturas, vagaPublica } from "../controllers/VagaController.js";
import { Favorito, Projeto } from "../models/Candidata.js";
import { Comentario, Conexao, Curtida, PerfilComunidade, Publicacao } from "../models/Comunidade.js";
import { PerfilEmpresa, PublicacaoEmpresa, Vaga } from "../models/Empresarial.js";
import { imagensDe as imagensDePerfil } from "../models/Imagem.js";
import { Empresa, Usuaria } from "../models/index.js";
import { contasPremium } from "../models/Premium.js";
import { PublicacaoImagem } from "../models/RedeSocial.js";
import { ComentarioConta, PublicacaoEmpresaImagem, PublicacaoSalva, Reacao } from "../models/Social.js";
import { lerImagem, novaChave } from "../utils/imagem.js";
import { notificar } from "./notificacoes.js";
import { empresasVerificadas } from "./representante.js";
import { contasSuspensas } from "./suspensao.js";

/*
 * Rede social da Bloom: publicações de candidatas ("u<id>") e de empresas ("e<id>")
 * com curtidas, comentários, compartilhamentos e salvos de qualquer tipo de conta.
 *
 * Curtidas/comentários de candidatas em publicações de candidatas continuam nas tabelas
 * originais (CURTIDA e COMENTARIO). As demais combinações ficam em PUBLICACAO_REACAO e
 * PUBLICACAO_COMENTARIO. Os compartilhamentos são as mensagens que levam a publicação
 * (MENSAGEM.publicacao_ref e MENSAGEM_DIRETA.publicacao_ref).
 */

export const MAX_IMAGENS = 4;
export const LIMITE_COMENTARIO = 500;
const LIMITE_IMAGEM = 2 * 1024 * 1024;
const medida = (v) => (Number.isInteger(v) && v > 0 && v <= 10000 ? v : null);
const lista0 = (ids) => (ids.length ? ids : [0]);
const listaInteresses = (s) => (s ? s.split(",").map((i) => i.trim()).filter(Boolean) : []);

export function lerRef(valor) {
  const m = /^([uep])([1-9]\d{0,9})$/.exec(String(valor ?? ""));
  return m ? { origem: { u: "integrante", e: "empresa", p: "projeto" }[m[1]], id: Number(m[2]), ref: m[0] } : null;
}
export const refDe = (origem, id) => `${origem === "empresa" ? "e" : "u"}${id}`;
export const ator = (req) => ({ tipo: req.auth.tipo, id: req.auth.sub });
const usaTabelaOriginal = (alvo, quem) => alvo.origem === "integrante" && quem.tipo === "usuaria";
const mesmaConta = (a, b) => a && b && a.tipo === b.tipo && a.id === b.id;

/* ---------------------------------------------------------------- imagens */

/**
 * Lê as imagens enviadas numa publicação.
 * Aceita `imagens: [{ dataUrl, largura, altura } | { chave }]` (a chave mantém uma imagem já salva)
 * e o formato antigo `imagem` (uma só). Retorna `imagens: undefined` quando nada foi enviado.
 */
export function lerImagens(body = {}) {
  let entrada;
  if (Array.isArray(body.imagens)) entrada = body.imagens;
  else if (body.imagem === null) entrada = [];
  else if (body.imagem !== undefined) entrada = [{ dataUrl: body.imagem, largura: body.largura, altura: body.altura }];
  else return { imagens: undefined };

  if (entrada.length > MAX_IMAGENS) return { falha: [`Use até ${MAX_IMAGENS} imagens por publicação.`, "imagens"] };
  const imagens = [];
  for (const item of entrada) {
    if (typeof item?.chave === "string" && /^[0-9a-f]{32}$/.test(item.chave)) {
      imagens.push({ chave: item.chave });
      continue;
    }
    const lida = lerImagem(item?.dataUrl, LIMITE_IMAGEM);
    if (lida.erro) return { falha: [lida.erro, "imagens"] };
    imagens.push({ ...lida, largura: medida(item.largura), altura: medida(item.altura) });
  }
  return { imagens };
}

const modeloImagem = (origem) => (origem === "empresa" ? PublicacaoEmpresaImagem : PublicacaoImagem);

/** Quantas imagens a publicação terá depois de aplicar `imagens` (undefined = mantém as atuais). */
export async function totalImagensDepois(origem, publicacaoId, imagens) {
  const atuais = publicacaoId ? await modeloImagem(origem).findAll({ attributes: ["chave"], where: { publicacaoId } }) : [];
  if (imagens === undefined) return atuais.length;
  const existentes = new Set(atuais.map((a) => a.chave));
  return imagens.filter((i) => !i.chave || existentes.has(i.chave)).length;
}

/** Substitui as imagens da publicação pela lista recebida, mantendo as que vieram por chave. */
export async function gravarImagens(origem, publicacaoId, imagens, transaction) {
  if (imagens === undefined) return;
  const Modelo = modeloImagem(origem);
  const atuais = await Modelo.findAll({ attributes: ["id", "chave"], where: { publicacaoId }, transaction });
  const manter = new Set(imagens.filter((i) => i.chave).map((i) => i.chave));
  const remover = atuais.filter((a) => !manter.has(a.chave)).map((a) => a.id);
  if (remover.length) await Modelo.destroy({ where: { id: { [Op.in]: remover } }, transaction });
  const existentes = new Set(atuais.map((a) => a.chave));
  for (const [ordem, img] of imagens.entries()) {
    if (img.chave) {
      if (existentes.has(img.chave)) await Modelo.update({ ordem }, { where: { publicacaoId, chave: img.chave }, transaction });
      continue;
    }
    await Modelo.create(
      { publicacaoId, ordem, chave: novaChave(), mime: img.mime, dados: img.dados, largura: img.largura, altura: img.altura },
      { transaction }
    );
  }
}

async function imagensDas(origem, ids) {
  const mapa = new Map();
  if (!ids.length) return mapa;
  const linhas = await modeloImagem(origem).findAll({
    attributes: ["publicacaoId", "chave", "largura", "altura", "ordem", "id"],
    where: { publicacaoId: { [Op.in]: ids } },
    order: [["ordem", "ASC"], ["id", "ASC"]],
  });
  for (const l of linhas) {
    if (!mapa.has(l.publicacaoId)) mapa.set(l.publicacaoId, []);
    mapa.get(l.publicacaoId).push({ url: `/imagens/${l.chave}`, chave: l.chave, largura: l.largura, altura: l.altura });
  }
  return mapa;
}

/* ---------------------------------------------------------------- autores */

async function candidatas(ids) {
  const unicos = [...new Set(ids)];
  if (!unicos.length) return new Map();
  const [contas, perfis, imagens, premium] = await Promise.all([
    Usuaria.findAll({ attributes: ["id", "nome"], where: { id: { [Op.in]: unicos } } }),
    PerfilComunidade.findAll({ where: { usuariaId: { [Op.in]: unicos } } }),
    imagensDePerfil("usuaria", unicos),
    contasPremium("usuaria", unicos),
  ]);
  const perfilDe = new Map(perfis.map((p) => [p.usuariaId, p]));
  return new Map(
    contas.map((c) => {
      const p = perfilDe.get(c.id);
      const { foto, capa } = imagens.get(c.id);
      return [
        c.id,
        { tipo: "usuaria", id: c.id, nome: c.nome, detalhe: p?.area ?? "", area: p?.area ?? "", interesses: listaInteresses(p?.interesses), bio: p?.bio ?? "", foto, capa, premium: premium.has(c.id) },
      ];
    })
  );
}

async function empresas(ids) {
  const unicos = [...new Set(ids)];
  if (!unicos.length) return new Map();
  const [contas, perfis, imagens, premium, verificadas] = await Promise.all([
    Empresa.findAll({ attributes: ["id", "nome"], where: { id: { [Op.in]: unicos } } }),
    PerfilEmpresa.findAll({ attributes: ["empresaId", "areaAtuacao", "localizacao"], where: { empresaId: { [Op.in]: unicos } } }),
    imagensDePerfil("empresa", unicos),
    contasPremium("empresa", unicos),
    empresasVerificadas(unicos),
  ]);
  const perfilDe = new Map(perfis.map((p) => [p.empresaId, p]));
  return new Map(
    contas.map((c) => {
      const { foto, capa } = imagens.get(c.id);
      const p = perfilDe.get(c.id);
      return [
        c.id,
        { tipo: "empresa", id: c.id, nome: c.nome, detalhe: p?.areaAtuacao || "Empresa", foto, capa, premium: premium.has(c.id), verificada: verificadas.has(c.id) },
      ];
    })
  );
}

async function contasDe(lista) {
  const [u, e] = await Promise.all([
    candidatas(lista.filter((c) => c.tipo === "usuaria").map((c) => c.id)),
    empresas(lista.filter((c) => c.tipo === "empresa").map((c) => c.id)),
  ]);
  return (tipo, id) => (tipo === "empresa" ? e.get(id) : u.get(id)) ?? { tipo, id, nome: tipo === "empresa" ? "Empresa" : "Integrante", detalhe: "", foto: null };
}

/* ---------------------------------------------------------------- contagens */

export async function compartilhamentos(refs) {
  if (!refs.length) return new Map();
  const linhas = await sequelize.query(
    `SELECT publicacao_ref AS ref, COUNT(*) AS total FROM (
        SELECT publicacao_ref FROM MENSAGEM WHERE publicacao_ref IN (:refs) AND apagada_em IS NULL
        UNION ALL
        SELECT publicacao_ref FROM MENSAGEM_DIRETA WHERE publicacao_ref IN (:refs) AND apagada_em IS NULL
     ) envios GROUP BY publicacao_ref`,
    { replacements: { refs }, type: QueryTypes.SELECT }
  );
  return new Map(linhas.map((l) => [l.ref, Number(l.total)]));
}

/**
 * Monta as publicações (de candidatas e de empresas) no formato usado pelo feed.
 * Mantém a ordem recebida: primeiro `integrantes`, depois `daEmpresas`.
 */
export async function montarPublicacoes({ integrantes = [], daEmpresas = [] }, quem) {
  if (!integrantes.length && !daEmpresas.length) return [];
  const idsU = integrantes.map((p) => p.id);
  const idsE = daEmpresas.map((p) => p.id);
  const refs = [...idsU.map((id) => `u${id}`), ...idsE.map((id) => `e${id}`)];
  const autoresU = [...new Set(integrantes.map((p) => p.usuariaId))];

  const [contas, curtidasU, comentariosU, reacoes, comentariosN, imgsU, imgsE, envios, salvas, sigo, suspU, suspE] = await Promise.all([
    contasDe([...autoresU.map((id) => ({ tipo: "usuaria", id })), ...daEmpresas.map((p) => ({ tipo: "empresa", id: p.empresaId }))]),
    idsU.length ? Curtida.findAll({ attributes: ["publicacaoId", "usuariaId"], where: { publicacaoId: { [Op.in]: idsU } } }) : [],
    idsU.length ? Comentario.findAll({ attributes: ["publicacaoId", "usuariaId"], where: { publicacaoId: { [Op.in]: idsU } } }) : [],
    Reacao.findAll({ attributes: ["ref", "contaTipo", "contaId"], where: { ref: { [Op.in]: refs } } }),
    ComentarioConta.findAll({ attributes: ["ref", "contaTipo", "contaId"], where: { ref: { [Op.in]: refs } } }),
    imagensDas("integrante", idsU),
    imagensDas("empresa", idsE),
    compartilhamentos(refs),
    quem?.id > 0 ? PublicacaoSalva.findAll({ attributes: ["ref"], where: { contaTipo: quem.tipo, contaId: quem.id, ref: { [Op.in]: refs } } }) : [],
    quem?.tipo === "usuaria" && quem.id > 0 && autoresU.length
      ? Conexao.findAll({ attributes: ["seguidaId"], where: { seguidoraId: quem.id, seguidaId: { [Op.in]: autoresU } } })
      : [],
    contasSuspensas("usuaria"),
    contasSuspensas("empresa"),
  ]);

  const visivel = (tipo, id) => mesmaConta({ tipo, id }, quem) || !(tipo === "empresa" ? suspE : suspU).has(id);
  const salvasRefs = new Set(salvas.map((s) => s.ref));
  const seguidas = new Set(sigo.map((c) => c.seguidaId));

  const contar = (ref, idU) => {
    const daRef = reacoes.filter((r) => r.ref === ref);
    const antigas = idU ? curtidasU.filter((c) => c.publicacaoId === idU) : [];
    const coments =
      comentariosN.filter((c) => c.ref === ref && visivel(c.contaTipo, c.contaId)).length +
      (idU ? comentariosU.filter((c) => c.publicacaoId === idU && visivel("usuaria", c.usuariaId)).length : 0);
    const curtiu =
      quem?.tipo === "usuaria" && idU
        ? antigas.some((c) => c.usuariaId === quem.id)
        : daRef.some((r) => r.contaTipo === quem?.tipo && r.contaId === quem?.id);
    return { curtidas: daRef.length + antigas.length, curtiu, comentarios: coments, compartilhamentos: envios.get(ref) ?? 0, salva: salvasRefs.has(ref) };
  };

  const base = (p, origem, autor, imagens) => ({
    ref: refDe(origem, p.id),
    id: p.id,
    origem,
    tipo: p.tipo,
    texto: p.texto,
    imagens,
    imagem: imagens[0] ?? null,
    criadaEm: p.criadaEm,
    editadaEm: p.editadaEm ?? null,
    autor,
    minha: mesmaConta(autor, quem),
  });

  return [
    ...integrantes.map((p) => {
      const autor = { ...contas("usuaria", p.usuariaId), seguindo: seguidas.has(p.usuariaId) };
      return { ...base(p, "integrante", autor, imgsU.get(p.id) ?? []), ...contar(`u${p.id}`, p.id), autora: autor };
    }),
    ...daEmpresas.map((p) => ({ ...base(p, "empresa", contas("empresa", p.empresaId), imgsE.get(p.id) ?? []), ...contar(`e${p.id}`, null) })),
  ];
}

/* ---------------------------------------------------------------- vagas no feed */

export async function montarVagas(vagas, quem) {
  if (!vagas.length) return [];
  const [donas, totais, favoritas] = await Promise.all([
    empresasDas(vagas),
    totaisCandidaturas(vagas),
    quem?.tipo === "usuaria" ? Favorito.findAll({ attributes: ["vagaId"], where: { usuariaId: quem.id, vagaId: { [Op.in]: vagas.map((v) => v.id) } } }) : [],
  ]);
  const salvas = new Set(favoritas.map((f) => f.vagaId));
  return vagas.map((v) => {
    const vaga = vagaPublica(v, donas.get(v.perfilEmpresaId), totais.get(v.id));
    return {
      ref: `v${v.id}`,
      id: v.id,
      origem: "vaga",
      criadaEm: v.dataPublicacao ? `${v.dataPublicacao}T12:00:00` : null,
      vaga,
      salva: salvas.has(v.id),
      minha: quem?.tipo === "empresa" && vaga.empresa?.id === quem.id,
    };
  });
}

/* ---------------------------------------------------------------- acesso a uma publicação */

/** Carrega a publicação e diz de quem ela é. Retorna null se não existir ou se a autora estiver suspensa. */
export async function carregarAlvo(ref, quem) {
  const alvo = lerRef(ref);
  if (!alvo) return null;
  const linha =
    alvo.origem === "empresa"
      ? await PublicacaoEmpresa.findByPk(alvo.id)
      : alvo.origem === "projeto"
        ? await Projeto.findByPk(alvo.id, { attributes: { exclude: ["imagem"] } })
        : await Publicacao.findByPk(alvo.id);
  if (!linha) return null;
  const dono = alvo.origem === "empresa" ? { tipo: "empresa", id: linha.empresaId } : { tipo: "usuaria", id: linha.usuariaId };
  if (!mesmaConta(dono, quem) && (await contasSuspensas(dono.tipo)).has(dono.id)) return null;
  return { ...alvo, linha, dono };
}

export async function publicacaoUnica(alvo, quem) {
  const [item] = await montarPublicacoes(alvo.origem === "empresa" ? { daEmpresas: [alvo.linha] } : { integrantes: [alvo.linha] }, quem);
  return item;
}

async function nomeDe(quem) {
  const conta = quem.tipo === "empresa" ? await Empresa.findByPk(quem.id, { attributes: ["nome"] }) : await Usuaria.findByPk(quem.id, { attributes: ["nome"] });
  return conta?.nome ?? (quem.tipo === "empresa" ? "Uma empresa" : "Uma integrante");
}

async function avisarDono(alvo, quem, tipo, acao) {
  if (mesmaConta(alvo.dono, quem)) return;
  await notificar({
    tipoConta: alvo.dono.tipo,
    contaId: alvo.dono.id,
    tipo,
    texto: `${await nomeDe(quem)} ${acao}.`,
    link: alvo.origem === "projeto" ? `/candidata/projetos/${alvo.id}` : alvo.dono.tipo === "empresa" ? `/empresa/publicacoes/${alvo.ref}` : `/candidata/publicacoes/${alvo.id}`,
    chave: `${tipo}-publicacao-${alvo.ref}`,
  });
}

/* ---------------------------------------------------------------- curtidas */

async function contarCurtidas(alvo) {
  const [antigas, novas] = await Promise.all([
    alvo.origem === "integrante" ? Curtida.count({ where: { publicacaoId: alvo.id } }) : 0,
    Reacao.count({ where: { ref: alvo.ref } }),
  ]);
  return antigas + novas;
}

export async function alternarCurtida(alvo, quem) {
  let curtiu;
  try {
    if (usaTabelaOriginal(alvo, quem)) {
      const existente = await Curtida.findOne({ where: { publicacaoId: alvo.id, usuariaId: quem.id } });
      if (existente) await existente.destroy();
      else await Curtida.create({ publicacaoId: alvo.id, usuariaId: quem.id });
      curtiu = !existente;
    } else {
      const existente = await Reacao.findOne({ where: { ref: alvo.ref, contaTipo: quem.tipo, contaId: quem.id } });
      if (existente) await existente.destroy();
      else await Reacao.create({ ref: alvo.ref, contaTipo: quem.tipo, contaId: quem.id });
      curtiu = !existente;
    }
  } catch (e) {
    // Dois cliques simultâneos: a curtida já foi gravada pelo outro pedido.
    if (e.name !== "SequelizeUniqueConstraintError") throw e;
    curtiu = true;
  }
  if (curtiu) await avisarDono(alvo, quem, "curtida", alvo.origem === "projeto" ? `curtiu seu projeto ${alvo.linha.nome}` : "curtiu sua publicação");
  return { curtiu, curtidas: await contarCurtidas(alvo) };
}

/* ---------------------------------------------------------------- comentários */

async function comentariosVisiveis(alvo, quem) {
  const [antigos, novos, suspU, suspE] = await Promise.all([
    alvo.origem === "integrante" ? Comentario.findAll({ where: { publicacaoId: alvo.id } }) : [],
    ComentarioConta.findAll({ where: { ref: alvo.ref } }),
    contasSuspensas("usuaria"),
    contasSuspensas("empresa"),
  ]);
  const visivel = (c) => mesmaConta({ tipo: c.contaTipo, id: c.contaId }, quem) || !(c.contaTipo === "empresa" ? suspE : suspU).has(c.contaId);
  return [
    ...antigos.map((c) => ({ id: `c${c.id}`, contaTipo: "usuaria", contaId: c.usuariaId, texto: c.texto, criadoEm: c.criadoEm, original: true })),
    ...novos.map((c) => ({ id: `n${c.id}`, contaTipo: c.contaTipo, contaId: c.contaId, texto: c.texto, criadoEm: c.criadoEm, original: false })),
  ]
    .filter(visivel)
    .sort((a, b) => new Date(a.criadoEm) - new Date(b.criadoEm) || a.id.localeCompare(b.id));
}

function comentarioJson(c, conta, alvo, quem) {
  const autor = { tipo: c.contaTipo, ...conta(c.contaTipo, c.contaId) };
  const minha = mesmaConta(autor, quem);
  return {
    id: c.id,
    texto: c.texto,
    criadoEm: c.criadoEm,
    autor,
    minha,
    podeExcluir: minha || mesmaConta(alvo.dono, quem),
    // A denúncia de comentários usa o id da tabela COMENTARIO.
    idDenuncia: c.original ? Number(c.id.slice(1)) : null,
  };
}

export async function listarComentarios(alvo, quem) {
  const lista = await comentariosVisiveis(alvo, quem);
  const conta = await contasDe(lista.map((c) => ({ tipo: c.contaTipo, id: c.contaId })));
  return lista.map((c) => comentarioJson(c, conta, alvo, quem));
}

export async function comentar(alvo, quem, texto) {
  let criado;
  if (usaTabelaOriginal(alvo, quem)) {
    const c = await Comentario.create({ publicacaoId: alvo.id, usuariaId: quem.id, texto });
    criado = { id: `c${c.id}`, contaTipo: "usuaria", contaId: quem.id, texto: c.texto, criadoEm: c.criadoEm, original: true };
  } else {
    const c = await ComentarioConta.create({ ref: alvo.ref, contaTipo: quem.tipo, contaId: quem.id, texto });
    criado = { id: `n${c.id}`, contaTipo: quem.tipo, contaId: quem.id, texto: c.texto, criadoEm: c.criadoEm, original: false };
  }
  await avisarDono(alvo, quem, "comentario", alvo.origem === "projeto" ? `comentou seu projeto ${alvo.linha.nome}` : "comentou sua publicação");
  const conta = await contasDe([quem]);
  return { comentario: comentarioJson(criado, conta, alvo, quem), comentarios: (await comentariosVisiveis(alvo, quem)).length };
}

/** Exclui um comentário ("c<id>" ou "n<id>"). Retorna { status, erro } ou { comentarios }. */
export async function excluirComentario(idComentario, quem) {
  const m = /^([cn])([1-9]\d{0,9})$/.exec(String(idComentario ?? ""));
  if (!m) return { status: 404, erro: "Comentário não encontrado." };
  const id = Number(m[2]);
  const linha = m[1] === "c" ? await Comentario.findByPk(id) : await ComentarioConta.findByPk(id);
  if (!linha) return { status: 404, erro: "Comentário não encontrado." };
  const autor = m[1] === "c" ? { tipo: "usuaria", id: linha.usuariaId } : { tipo: linha.contaTipo, id: linha.contaId };
  const ref = m[1] === "c" ? `u${linha.publicacaoId}` : linha.ref;
  const alvo = lerRef(ref);
  const pub = alvo && (alvo.origem === "empresa" ? await PublicacaoEmpresa.findByPk(alvo.id) : await Publicacao.findByPk(alvo.id));
  const dono = pub ? (alvo.origem === "empresa" ? { tipo: "empresa", id: pub.empresaId } : { tipo: "usuaria", id: pub.usuariaId }) : null;
  if (!mesmaConta(autor, quem) && !mesmaConta(dono, quem)) {
    return { status: 403, erro: "Você só pode excluir seus comentários ou comentários nas suas publicações." };
  }
  await linha.destroy();
  return { comentarios: alvo ? (await comentariosVisiveis({ ...alvo, dono }, quem)).length : 0 };
}

/* ---------------------------------------------------------------- salvos */

export async function definirSalva(alvo, quem, salvar) {
  if (salvar) {
    await PublicacaoSalva.findOrCreate({ where: { ref: alvo.ref, contaTipo: quem.tipo, contaId: quem.id } }).catch((e) => {
      if (e.name !== "SequelizeUniqueConstraintError") throw e;
    });
  } else {
    await PublicacaoSalva.destroy({ where: { ref: alvo.ref, contaTipo: quem.tipo, contaId: quem.id } });
  }
  return { salva: salvar };
}

export async function listarSalvas(quem) {
  const salvas = await PublicacaoSalva.findAll({ where: { contaTipo: quem.tipo, contaId: quem.id }, order: [["criadaEm", "DESC"], ["id", "DESC"]], limit: 200 });
  const refs = salvas.map((s) => lerRef(s.ref)).filter(Boolean);
  const idsU = refs.filter((r) => r.origem === "integrante").map((r) => r.id);
  const idsE = refs.filter((r) => r.origem === "empresa").map((r) => r.id);
  const [linhasU, linhasE, suspU, suspE] = await Promise.all([
    idsU.length ? Publicacao.findAll({ where: { id: { [Op.in]: idsU } } }) : [],
    idsE.length ? PublicacaoEmpresa.findAll({ where: { id: { [Op.in]: idsE } } }) : [],
    contasSuspensas("usuaria"),
    contasSuspensas("empresa"),
  ]);
  const itens = await montarPublicacoes(
    { integrantes: linhasU.filter((p) => !suspU.has(p.usuariaId)), daEmpresas: linhasE.filter((p) => !suspE.has(p.empresaId)) },
    quem
  );
  const porRef = new Map(itens.map((i) => [i.ref, i]));
  return salvas.map((s) => porRef.get(s.ref)).filter(Boolean);
}

/* ---------------------------------------------------------------- feed */

const paraLike = (s) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export async function lerFeed({ quem, pagina = 1, filtro, tipo, origem, busca, autor, porPagina = 20 }) {
  const limite = porPagina * pagina + 1;
  const [suspU, suspE] = await Promise.all([contasSuspensas("usuaria"), contasSuspensas("empresa")]);
  const semU = lista0([...suspU].filter((i) => !(quem.tipo === "usuaria" && i === quem.id)));
  const semE = lista0([...suspE].filter((i) => !(quem.tipo === "empresa" && i === quem.id)));
  const autorRef = autor ? lerRef(autor) : null;
  const termo = (busca ?? "").trim().slice(0, 100);

  const querU = !autorRef ? !origem || origem === "integrante" : autorRef.origem === "integrante";
  const querE = !autorRef ? (!origem || origem === "empresa") && filtro !== "seguindo" : autorRef.origem === "empresa";
  const querV = !autorRef && !tipo && filtro !== "seguindo" && (!origem || origem === "vaga");

  const whereU = { usuariaId: { [Op.notIn]: semU } };
  const whereE = { empresaId: { [Op.notIn]: semE } };
  if (tipo) whereU.tipo = whereE.tipo = tipo;
  if (termo) whereU.texto = whereE.texto = { [Op.like]: paraLike(termo) };
  if (autorRef?.origem === "integrante") whereU.usuariaId = { [Op.eq]: autorRef.id, [Op.notIn]: semU };
  if (autorRef?.origem === "empresa") whereE.empresaId = { [Op.eq]: autorRef.id, [Op.notIn]: semE };
  if (filtro === "seguindo" && quem.tipo === "usuaria") {
    const seguidas = await Conexao.findAll({ attributes: ["seguidaId"], where: { seguidoraId: quem.id } });
    whereU.usuariaId = { [Op.in]: [quem.id, ...seguidas.map((c) => c.seguidaId)], [Op.notIn]: semU };
  }

  const ordem = [["criadaEm", "DESC"], ["id", "DESC"]];
  const [linhasU, linhasE, vagas] = await Promise.all([
    querU ? Publicacao.findAll({ where: whereU, order: ordem, limit: limite }) : [],
    querE ? PublicacaoEmpresa.findAll({ where: whereE, order: ordem, limit: limite }) : [],
    querV ? vagasAbertas({ termo, semE, limite }) : [],
  ]);

  const [publicacoes, itensVagas] = await Promise.all([montarPublicacoes({ integrantes: linhasU, daEmpresas: linhasE }, quem), montarVagas(vagas, quem)]);
  const todos = [...publicacoes, ...itensVagas].sort((a, b) => new Date(b.criadaEm) - new Date(a.criadaEm));
  const inicio = (pagina - 1) * porPagina;
  return { itens: todos.slice(inicio, inicio + porPagina), temMais: todos.length > inicio + porPagina };
}

async function vagasAbertas({ termo, semE, limite }) {
  const perfis = await PerfilEmpresa.findAll({ attributes: ["id"], where: { empresaId: { [Op.notIn]: semE } } });
  const where = { status: "Aberta", perfilEmpresaId: { [Op.in]: lista0(perfis.map((p) => p.id)) } };
  if (termo) {
    const like = paraLike(termo);
    where[Op.or] = [{ titulo: { [Op.like]: like } }, { descricao: { [Op.like]: like } }, { area: { [Op.like]: like } }];
  }
  return Vaga.findAll({ where, order: [["dataPublicacao", "DESC"], ["id", "DESC"]], limit: limite });
}

/* ---------------------------------------------------------------- limpeza */

/** Remove curtidas, comentários e salvos ligados às publicações (ao excluir a publicação). */
export async function limparInteracoes(refs, transaction) {
  const lista = refs.filter(Boolean);
  if (!lista.length) return;
  const where = { ref: { [Op.in]: lista } };
  await Reacao.destroy({ where, transaction });
  await ComentarioConta.destroy({ where, transaction });
  await PublicacaoSalva.destroy({ where, transaction });
}

/* ---------------------------------------------------------------- em alta */

const HASHTAG = /(?:^|[^\p{L}\p{N}_&/])#([\p{L}\p{N}_]{2,40})/gu;
const JANELA_EM_ALTA = 14 * 24 * 60 * 60 * 1000;

/** Hashtags mais usadas nas últimas 2 semanas, em publicações de candidatas e de empresas. */
export async function assuntosEmAlta(limite = 6) {
  const [suspU, suspE] = await Promise.all([contasSuspensas("usuaria"), contasSuspensas("empresa")]);
  const desde = { [Op.gte]: new Date(Date.now() - JANELA_EM_ALTA) };
  const comTag = { [Op.like]: "%#%" };
  const [linhasU, linhasE] = await Promise.all([
    Publicacao.findAll({ attributes: ["texto"], where: { criadaEm: desde, texto: comTag, usuariaId: { [Op.notIn]: lista0([...suspU]) } }, order: [["criadaEm", "DESC"]], limit: 500 }),
    PublicacaoEmpresa.findAll({ attributes: ["texto"], where: { criadaEm: desde, texto: comTag, empresaId: { [Op.notIn]: lista0([...suspE]) } }, order: [["criadaEm", "DESC"]], limit: 500 }),
  ]);
  const contagem = new Map();
  for (const { texto } of [...linhasU, ...linhasE]) {
    const tags = new Map();
    for (const m of (texto ?? "").matchAll(HASHTAG)) {
      const chave = m[1].toLocaleLowerCase("pt-BR");
      if (!tags.has(chave)) tags.set(chave, m[1]);
    }
    for (const [chave, original] of tags) {
      const atual = contagem.get(chave) ?? { tag: original, publicacoes: 0 };
      atual.publicacoes += 1;
      contagem.set(chave, atual);
    }
  }
  return [...contagem.values()].sort((a, b) => b.publicacoes - a.publicacoes || a.tag.localeCompare(b.tag, "pt-BR")).slice(0, limite);
}
