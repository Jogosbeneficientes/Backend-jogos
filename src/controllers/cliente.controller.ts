import { Request, Response } from 'express';
import { ClienteService } from '../services/cliente.service';
import { lerPaginacao } from '../utils/paginacao';
import { lerIdInteiro } from '../utils/validador';

export class ClienteController {
  constructor(private clienteService: ClienteService) {}

  criar = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.clienteService.criar(req.body));
  };

  listar = async (req: Request, res: Response): Promise<void> => {
    const busca = typeof req.query.busca === 'string' ? req.query.busca : undefined;
    res.status(200).json(await this.clienteService.listar(busca, lerPaginacao(req.query)));
  };

  buscarPorId = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.clienteService.buscarPorId(lerIdInteiro(req.params.id)));
  };

  atualizar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.clienteService.atualizar(lerIdInteiro(req.params.id), req.body));
  };

  excluir = async (req: Request, res: Response): Promise<void> => {
    await this.clienteService.excluir(lerIdInteiro(req.params.id));
    res.status(204).send();
  };
}
