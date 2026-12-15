"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
router.get("/teste_de_servidor", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Servidor funcionando!",
    });
});
exports.default = router;
