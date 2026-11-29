import { TIPOS } from "./ComunidadeController.js";
import * as Social from "../services/social.js";

const erro = (res, status, mensagem, campo) => res.status(status).json({ erro: mensagem, campo });
const texto = (v) => (typeof v === "string" ? v.trim() : "");

const comTratamento = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    console.error(e);
    return erro(res, 500, "Erro interno. Tente novamente mais tarde.");
  }
};

async function alvoOu404(req, res) {
  const alvo = await Social.carregarAlvo(req.params.ref, Social.ator(req));
  if (!alvo) erro(res, 404, "Publicação não encontrada.");
  return alvo;
}

export const feed = comTratamento(async (req, res) => {
  const tipo = texto(req.query.tipo);
  if (tipo && !TIPOS.includes(tipo)) return erro(res, 400, "Tipo de publicação inválido.");
  const origem = texto(req.query.origem);
  if (origem && !["integrante", "empresa", "vaga"].includes(origem)) return erro(res, 400, "Origem inválida.");
  const autor = texto(req.query.autor);
  if (autor && !Social.lerRef(autor)) return erro(res, 400, "Autor inválido.");

  const r = await Social.lerFeed({
    quem: Social.ator(req),
    pagina: Math.min(50, Math.max(1, Number(req.query.pagina) || 1)),
    filtro: texto(req.query.filtro) === "seguindo" ? "seguindo" : "",
    tipo,
    origem,
    busca: texto(req.query.busca),
    autor,
  });
  return res.json(r);
});

export const ver = comTratamento(async (req, res) => {
  const alvo = await alvoOu404(req, res);
  if (!alvo) return undefined;
  return res.json({ publicacao: await Social.publicacaoUnica(alvo, Social.ator(req)) });
});

export const curtir = comTratamento(async (req, res) => {
  const alvo = await alvoOu404(req, res);
  if (!alvo) return undefined;
  return res.json(await Social.alternarCurtida(alvo, Social.ator(req)));
});

export const comentarios = comTratamento(async (req, res) => {
  const alvo = await alvoOu404(req, res);
  if (!alvo) return undefined;
  return res.json({ comentarios: await Social.listarComentarios(alvo, Social.ator(req)) });
});

export const comentar = comTratamento(async (req, res) => {
  const alvo = await alvoOu404(req, res);
  if (!alvo) return undefined;
  const conteudo = texto(req.body?.texto);
  if (!conteudo) return erro(res, 400, "Escreva um comentário.", "texto");
  if (conteudo.length > Social.LIMITE_COMENTARIO) return erro(res, 400, `O comentário pode ter até ${Social.LIMITE_COMENTARIO} caracteres.`, "texto");
  return res.status(201).json(await Social.comentar(alvo, Social.ator(req), conteudo));
});

export const excluirComentario = comTratamento(async (req, res) => {
  const r = await Social.excluirComentario(req.params.id, Social.ator(req));
  if (r.erro) return erro(res, r.status, r.erro);
  return res.json(r);
});

export const salvar = comTratamento(async (req, res) => {
  const alvo = await alvoOu404(req, res);
  if (!alvo) return undefined;
  return res.json(await Social.definirSalva(alvo, Social.ator(req), true));
});

export const removerSalva = comTratamento(async (req, res) => {
  const alvo = Social.lerRef(req.params.ref);
  if (!alvo) return erro(res, 404, "Publicação não encontrada.");
  return res.json(await Social.definirSalva(alvo, Social.ator(req), false));
});

export const salvas = comTratamento(async (req, res) => {
  return res.json({ publicacoes: await Social.listarSalvas(Social.ator(req)) });
});

export const emAlta = comTratamento(async (req, res) => {
  return res.json({ assuntos: await Social.assuntosEmAlta() });
});
