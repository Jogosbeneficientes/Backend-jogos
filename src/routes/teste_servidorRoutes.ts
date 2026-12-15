import { Router } from "express";

const router = Router();

router.get("/teste_de_servidor", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Servidor funcionando!",
  });
});

export default router;