import { Request, Response } from 'express';
import { VaquinhaService } from '../services/vaquinha.service';
import { lerPaginacao } from '../utils/paginacao';
import { lerIdInteiro } from '../utils/validador';

export class VaquinhaController {
  constructor(private vaquinhaService: VaquinhaService) {}

  // Público
  listar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.vaquinhaService.listar(req.query.status, lerPaginacao(req.query)));
  };

  buscarPorId = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.vaquinhaService.buscarPorId(lerIdInteiro(req.params.id, 'vaquinhaId')));
  };

  listarApoiadores = async (req: Request, res: Response): Promise<void> => {
    res
      .status(200)
      .json(await this.vaquinhaService.listarApoiadores(lerIdInteiro(req.params.id, 'vaquinhaId'), lerPaginacao(req.query)));
  };

  // Admin
  criar = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.vaquinhaService.criar(req.body));
  };

  atualizar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.vaquinhaService.atualizar(lerIdInteiro(req.params.id), req.body));
  };

  excluir = async (req: Request, res: Response): Promise<void> => {
    await this.vaquinhaService.excluir(lerIdInteiro(req.params.id));
    res.status(204).send();
  };
}
