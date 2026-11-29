import * as Direct from "../services/direct.js";
import { abrirFluxo } from "../services/tempoReal.js";

const erro = (res, status, mensagem, campo) => res.status(status).json({ erro: mensagem, campo });
const idParam = (v) => (/^\d+$/.test(String(v)) ? Number(v) : null);
const quem = (req) => ({ tipo: req.auth.tipo, id: req.auth.sub });

const comTratamento = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) return erro(res, 500, "Erro interno. Tente novamente mais tarde.");
    return undefined;
  }
};

const responder = (res, r, ok = 200) => (r.falha ? erro(res, r.status ?? 400, ...r.falha) : res.status(ok).json(r));

// Cada rota com :ref confere se a conta participa da conversa antes de qualquer coisa.
const comConversa = (fn) =>
  comTratamento(async (req, res) => {
    const conv = await Direct.carregarConversa(req.params.ref, quem(req));
    if (!conv) return erro(res, 404, "Conversa não encontrada.");
    return fn(req, res, conv);
  });

export const eventos = comTratamento(async (req, res) => {
  abrirFluxo(req, res, quem(req));
  Direct.aoConectar(quem(req)).catch((e) => console.error("Entrega:", e.message));
});

export const listar = comTratamento(async (req, res) => {
  const caixa = req.query.caixa === "solicitacoes" ? "solicitacoes" : "principal";
  return res.json(await Direct.listar(quem(req), caixa));
});

export const abrir = comTratamento(async (req, res) => {
  const r = await Direct.abrirComCandidata(quem(req), idParam(req.body?.usuariaId));
  return responder(res, r, r.criada ? 201 : 200);
});

export const ver = comConversa(async (req, res, conv) => {
  return res.json(await Direct.detalhe(conv, quem(req), { antes: idParam(req.query.antes), depois: idParam(req.query.depois) }));
});

export const enviar = comConversa(async (req, res, conv) => responder(res, await Direct.enviar(conv, quem(req), req.body), 201));

export const apagar = comConversa(async (req, res, conv) => {
  const id = idParam(req.params.mensagemId);
  if (!id) return erro(res, 404, "Mensagem não encontrada.");
  return responder(res, await Direct.apagarMensagem(conv, quem(req), id));
});

export const solicitacao = comConversa(async (req, res, conv) => {
  const acao = req.body?.acao;
  if (!["aceitar", "recusar"].includes(acao)) return erro(res, 400, "Ação inválida.");
  return responder(res, await Direct.responderSolicitacao(conv, quem(req), acao));
});

export const preferencias = comConversa(async (req, res, conv) => responder(res, await Direct.atualizarPreferencias(conv, quem(req), req.body)));

export const ocultar = comConversa(async (req, res, conv) => responder(res, await Direct.ocultar(conv, quem(req))));

export const bloquear = comConversa(async (req, res, conv) => responder(res, await Direct.definirBloqueio(conv, quem(req), true)));
export const desbloquear = comConversa(async (req, res, conv) => responder(res, await Direct.definirBloqueio(conv, quem(req), false)));

export const digitando = comConversa(async (req, res, conv) => {
  Direct.digitando(conv, quem(req));
  return res.status(204).end();
});

export const lerConfiguracao = comTratamento(async (req, res) => res.json(await Direct.lerConfiguracao(quem(req))));
export const salvarConfiguracao = comTratamento(async (req, res) => {
  if (typeof req.body?.mostrarAtividade !== "boolean") return erro(res, 400, "Formato inválido.", "mostrarAtividade");
  return res.json(await Direct.salvarConfiguracao(quem(req), req.body));
});
