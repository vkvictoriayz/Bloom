import { Projeto } from "../models/Candidata.js";
import * as P from "../services/portfolio.js";

const erro = (res, status, mensagem, campo) => res.status(status).json({ erro: mensagem, campo });
const idParam = (v) => (/^\d+$/.test(String(v)) ? Number(v) : null);
const quem = (req) => ({ tipo: req.auth.tipo, id: req.auth.sub });
const texto = (v) => (typeof v === "string" ? v.trim() : "");

const comTratamento = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    if (e instanceof P.Falha) return erro(res, e.status ?? 400, e.message, e.campo);
    console.error(e);
    return erro(res, 500, "Erro interno. Tente novamente mais tarde.");
  }
};

const soCandidata = (req, res) => {
  if (req.auth.tipo === "usuaria") return true;
  erro(res, 403, "Empresas podem ver os projetos, mas não podem modificá-los.");
  return false;
};

async function projetoOu404(req, res) {
  const p = await P.carregar(idParam(req.params.id), quem(req));
  if (!p) erro(res, 404, "Projeto não encontrado.");
  return p;
}

export const capa = async (req, res) => {
  try {
    const id = idParam(req.params.id);
    const p = id && (await Projeto.findByPk(id, { attributes: ["imagem"] }));
    const partes = p?.imagem && /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(p.imagem);
    if (!partes) return erro(res, 404, "Capa não encontrada.");
    res.set({ "Content-Type": partes[1], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" });
    return res.send(Buffer.from(partes[2], "base64"));
  } catch (e) {
    console.error(e);
    return erro(res, 500, "Erro interno.");
  }
};

export const explorar = comTratamento(async (req, res) => {
  const ordem = ["recentes", "populares", "atualizados", "nome"].includes(req.query.ordem) ? req.query.ordem : "recentes";
  const categoria = texto(req.query.categoria);
  if (categoria && !P.CATEGORIAS.includes(categoria)) return erro(res, 400, "Categoria inválida.");
  return res.json({
    ...(await P.explorar(quem(req), {
      busca: texto(req.query.busca).slice(0, 100),
      tecnologia: texto(req.query.tecnologia).slice(0, 40),
      categoria,
      ordem,
      autora: idParam(req.query.autora),
      salvos: req.query.salvos === "1",
      pagina: Math.min(50, Math.max(1, Number(req.query.pagina) || 1)),
    })),
    categorias: P.CATEGORIAS,
  });
});

export const ver = comTratamento(async (req, res) => {
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  return res.json({ projeto: await P.detalhe(p, quem(req)) });
});

export const editavel = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  const [item] = await P.montar([p], quem(req), { completo: true });
  if (!item.podeEditar) return erro(res, 403, "Só a criadora e as colaboradoras podem editar este projeto.");
  return res.json({ projeto: { ...item, imagem: p.imagem ?? "" } });
});

export const portfolio = comTratamento(async (req, res) => {
  const id = req.params.usuariaId === "eu" && req.auth.tipo === "usuaria" ? req.auth.sub : idParam(req.params.usuariaId);
  const r = id && (await P.portfolio(id, quem(req)));
  if (!r) return erro(res, 404, "Portfólio não encontrado.");
  return res.json(r);
});

export const painel = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  return res.json(await P.painel(quem(req)));
});

export const criar = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await P.criar(quem(req), P.lerProjeto(req.body));
  for (const id of (Array.isArray(req.body?.convidar) ? req.body.convidar : []).slice(0, 10)) {
    await P.convidar(p, quem(req), idParam(id)).catch(() => {});
  }
  return res.status(201).json({ projeto: await P.detalhe(p, quem(req)) });
});

export const editar = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  const relacao = await P.relacaoDe(p, req.auth.sub);
  if (!["criadora", "ativa"].includes(relacao?.status)) return erro(res, 403, "Só a criadora e as colaboradoras podem editar este projeto.");
  await P.editar(p, quem(req), P.lerProjeto(req.body));
  return res.json({ projeto: await P.detalhe(p, quem(req)) });
});

export const excluir = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  if (p.usuariaId !== req.auth.sub) return erro(res, 403, "Só a criadora pode excluir o projeto.");
  await P.excluir(p);
  return res.status(204).end();
});

export const colaborar = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  return res.json(await P.pedirParaColaborar(p, quem(req), req.body?.mensagem));
});

export const sair = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  return res.json(await P.remover(p, req.auth.sub, quem(req)));
});

export const convidar = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  return res.json(await P.convidar(p, quem(req), idParam(req.body?.usuariaId), req.body?.mensagem));
});

export const participante = comTratamento(async (req, res) => {
  if (!soCandidata(req, res)) return undefined;
  const p = await projetoOu404(req, res);
  if (!p) return undefined;
  const usuariaId = idParam(req.params.usuariaId);
  const acao = req.body?.acao;
  if (acao === "aceitar" || acao === "recusar") return res.json(await P.responder(p, usuariaId, quem(req), acao));
  if (acao === "remover") return res.json(await P.remover(p, usuariaId, quem(req)));
  if (acao === "contribuicao") return res.json(await P.definirContribuicao(p, usuariaId, quem(req), req.body?.contribuicao));
  return erro(res, 400, "Ação inválida.");
});
