import { Router } from "express";
import { listarVaquinhas, buscarVaquinhaPorId, listarApoiadores, listarSorteios } from "../controllers/vaquinhaController.js";
const router = Router();
// Mapeia os caminhos HTTP das URLs aos métodos do controlador correspondentes
router.get('/vaquinha', listarVaquinhas);
router.get('/vaquinhaId', buscarVaquinhaPorId);
router.get('/apoiadores', listarApoiadores);
router.get('/sorteios', listarSorteios);
export default router;
//# sourceMappingURL=vaquinhaRoutes.js.map