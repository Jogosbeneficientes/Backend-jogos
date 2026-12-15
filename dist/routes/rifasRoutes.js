"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rifasController_js_1 = require("../controllers/rifasController.js");
const router = (0, express_1.Router)();
// Rotas de rifas
router.get("/rifas", rifasController_js_1.listarRifas);
router.get("/rifas/:id", rifasController_js_1.buscarRifaPorId);
router.get("/numeros", rifasController_js_1.listarNumeros);
exports.default = router;
