import express, { Router } from "express";
import * as D from "../controllers/DirectController.js";
import { exigirLogin } from "../middlewares/autenticacao.js";

// Mensagens no estilo Direct, para candidatas e empresas. Conversas: "d<id>" (entre candidatas) e "c<id>" (com empresa).
const router = Router();
router.use(exigirLogin(["usuaria", "empresa"]));

const pequeno = express.json({ limit: "4kb" });

router.get("/eventos", D.eventos);
router.get("/configuracao", D.lerConfiguracao);
router.put("/configuracao", pequeno, D.salvarConfiguracao);
router.get("/conversas", D.listar);
router.post("/conversas", pequeno, D.abrir);
router.get("/conversas/:ref", D.ver);
router.post("/conversas/:ref/mensagens", express.json({ limit: "3mb" }), D.enviar);
router.delete("/conversas/:ref/mensagens/:mensagemId", D.apagar);
router.post("/conversas/:ref/solicitacao", pequeno, D.solicitacao);
router.put("/conversas/:ref/preferencias", pequeno, D.preferencias);
router.delete("/conversas/:ref", D.ocultar);
router.put("/conversas/:ref/bloqueio", D.bloquear);
router.delete("/conversas/:ref/bloqueio", D.desbloquear);
router.post("/conversas/:ref/digitando", D.digitando);

export default router;
