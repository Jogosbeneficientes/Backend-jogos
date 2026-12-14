import { Router } from 'express';

import {
  listarBingos,
  buscarBingoPorId,
  listarCartelas
} from '../controllers/bingoController.js';

const router = Router();

// Mapeia os caminhos HTTP das URLs aos métodos do controlador correspondentes
router.get('/bingo', listarBingos);
router.get('/bingoId', buscarBingoPorId);
router.get('/cartelas', listarCartelas);
router.get('/sorteios', );

export default router;