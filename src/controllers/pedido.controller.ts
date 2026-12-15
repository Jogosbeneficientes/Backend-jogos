import { Request, Response } from 'express';
import { TIPOS_PEDIDO, StatusPedido, TipoPedido } from '../models/pedido.model';
import { PedidoService } from '../services/pedido.service';
import { AppError } from '../utils/AppError';
import { lerPaginacao } from '../utils/paginacao';
import { lerIdInteiro } from '../utils/validador';

export class PedidoController {
  constructor(private pedidoService: PedidoService) {}

  criar = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.pedidoService.criar(req.body));
  };

  buscarPorId = async (req: Request, res: Response): Promise<void> => {
    const token = req.header('X-Pedido-Token');
    res.status(200).json(await this.pedidoService.buscar(lerIdInteiro(req.params.id, 'pedidoId'), token));
  };

  cancelar = async (req: Request, res: Response): Promise<void> => {
    const token = req.header('X-Pedido-Token');
    await this.pedidoService.cancelar(lerIdInteiro(req.params.id, 'pedidoId'), token);
    res.status(204).send();
  };

  listarAdmin = async (req: Request, res: Response): Promise<void> => {
    const { tipo, campanhaId, status } = req.query;

    if (tipo !== undefined && !TIPOS_PEDIDO.includes(tipo as TipoPedido)) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', { tipo: `Deve ser um de: ${TIPOS_PEDIDO.join(', ')}.` });
    }
    const statusValidos = Object.values(StatusPedido);
    if (status !== undefined && !statusValidos.includes(status as StatusPedido)) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', { status: `Deve ser um de: ${statusValidos.join(', ')}.` });
    }

    const resultado = await this.pedidoService.listarAdmin(
      {
        tipo: tipo as TipoPedido | undefined,
        status: status as StatusPedido | undefined,
        campanhaId: campanhaId !== undefined ? lerIdInteiro(campanhaId, 'campanhaId') : undefined,
      },
      lerPaginacao(req.query)
    );
    res.status(200).json(resultado);
  };
}
