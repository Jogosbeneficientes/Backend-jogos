import { Request, Response } from 'express';
import { RifaService } from '../services/rifa.service';
import { lerPaginacao } from '../utils/paginacao';
import { lerIdInteiro } from '../utils/validador';

export class RifaController {
  constructor(private rifaService: RifaService) {}

  // Público
  listar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.rifaService.listar(req.query.status, lerPaginacao(req.query)));
  };

  buscarPorId = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.rifaService.buscarPorId(lerIdInteiro(req.params.id, 'rifaId')));
  };

  listarNumeros = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.rifaService.listarNumeros(lerIdInteiro(req.params.id, 'rifaId')));
  };

  // Admin
  criar = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.rifaService.criar(req.body));
  };

  atualizar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.rifaService.atualizar(lerIdInteiro(req.params.id), req.body));
  };

  sortear = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.rifaService.sortear(lerIdInteiro(req.params.id), req.body));
  };

  excluir = async (req: Request, res: Response): Promise<void> => {
    await this.rifaService.excluir(lerIdInteiro(req.params.id));
    res.status(204).send();
  };
}
