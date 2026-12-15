"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bingoController_js_1 = require("../controllers/bingoController.js");
const router = (0, express_1.Router)();
// Mapeia os caminhos HTTP das URLs aos métodos do controlador correspondentes
router.get('/bingo', bingoController_js_1.listarBingos);
router.get('/bingoId', bingoController_js_1.buscarBingoPorId);
router.get('/cartelas', bingoController_js_1.listarCartelas);
router.get('/sorteios');
exports.default = router;
