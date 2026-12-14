import { Router } from "express";
import { listarRifas, buscarRifaPorId, listarNumeros } from "../controllers/rifasController.js";
const router = Router();
// Rotas de rifas
router.get("/rifas", listarRifas);
router.get("/rifas/:id", buscarRifaPorId);
router.get("/numeros", listarNumeros);
export default router;
//# sourceMappingURL=rifasRoutes.js.map