"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const vaquinhaController_js_1 = require("../controllers/vaquinhaController.js");
const router = (0, express_1.Router)();
// Mapeia os caminhos HTTP das URLs aos métodos do controlador correspondentes
router.get('/vaquinha', vaquinhaController_js_1.listarVaquinhas);
router.get('/vaquinhaId', vaquinhaController_js_1.buscarVaquinhaPorId);
router.get('/apoiadores', vaquinhaController_js_1.listarApoiadores);
router.get('/sorteios', vaquinhaController_js_1.listarSorteios);
exports.default = router;
