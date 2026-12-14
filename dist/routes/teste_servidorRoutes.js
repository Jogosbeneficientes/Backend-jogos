import { Router } from "express";
const router = Router();
/**
 * @openapi
 * /teste_de_servidor:
 *   get:
 *     summary: Verificar funcionamento do servidor
 *     tags:
 *       - Sistema
 *     responses:
 *       200:
 *         description: Servidor funcionando corretamente
 */
router.get("/teste_de_servidor", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Servidor funcionando!",
    });
});
export default router;
//# sourceMappingURL=teste_servidorRoutes.js.map