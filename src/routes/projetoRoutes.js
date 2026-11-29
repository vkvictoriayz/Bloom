import express, { Router } from "express";
import * as P from "../controllers/ProjetoController.js";
import { exigirLogin } from "../middlewares/autenticacao.js";

// Portfólio de projetos: candidatas criam e colaboram; empresas visualizam.
const router = Router();

// A capa é carregada por <img>, que não envia o token; por isso fica antes da autenticação.
router.get("/:id/capa", P.capa);

router.use(exigirLogin(["usuaria", "empresa"]));
const corpo = express.json({ limit: "8kb" });
const comCapa = express.json({ limit: "800kb" });

router.get("/", P.explorar);
router.get("/painel", P.painel);
router.get("/portfolio/:usuariaId", P.portfolio);
router.post("/", comCapa, P.criar);
router.get("/:id", P.ver);
router.get("/:id/edicao", P.editavel);
router.put("/:id", comCapa, P.editar);
router.delete("/:id", P.excluir);
router.post("/:id/colaborar", corpo, P.colaborar);
router.delete("/:id/colaborar", P.sair);
router.post("/:id/convites", corpo, P.convidar);
router.put("/:id/participantes/:usuariaId", corpo, P.participante);

export default router;
