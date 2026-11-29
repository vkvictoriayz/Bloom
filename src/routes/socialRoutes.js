import express, { Router } from "express";
import * as S from "../controllers/SocialController.js";
import { exigirLogin } from "../middlewares/autenticacao.js";

// Rede social compartilhada por candidatas e empresas.
// As publicações são identificadas por "u<id>" (candidata) ou "e<id>" (empresa).
const router = Router();
router.use(exigirLogin(["usuaria", "empresa"]));

const corpo = express.json({ limit: "20kb" });

router.get("/feed", S.feed);
router.get("/salvas", S.salvas);
router.get("/em-alta", S.emAlta);
router.get("/publicacoes/:ref", S.ver);
router.post("/publicacoes/:ref/curtir", S.curtir);
router.get("/publicacoes/:ref/comentarios", S.comentarios);
router.post("/publicacoes/:ref/comentarios", corpo, S.comentar);
router.delete("/comentarios/:id", S.excluirComentario);
router.put("/publicacoes/:ref/salvar", S.salvar);
router.delete("/publicacoes/:ref/salvar", S.removerSalva);

export default router;
