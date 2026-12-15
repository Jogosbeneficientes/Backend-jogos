import { Request, Response } from 'express';
import { BingoService } from '../services/bingo.service';
import { lerPaginacao } from '../utils/paginacao';
import { lerIdInteiro } from '../utils/validador';

export class BingoController {
  constructor(private bingoService: BingoService) {}

  // Público
  listar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bingoService.listar(req.query.status, lerPaginacao(req.query)));
  };

  buscarPorId = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bingoService.buscarPorId(lerIdInteiro(req.params.id, 'bingoId')));
  };

  listarCartelas = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bingoService.listarCartelas(lerIdInteiro(req.params.id, 'bingoId'), req.query.status));
  };

  sorteio = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bingoService.sorteio(lerIdInteiro(req.params.id, 'bingoId')));
  };

  // Admin
  criar = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.bingoService.criar(req.body));
  };

  atualizar = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bingoService.atualizar(lerIdInteiro(req.params.id), req.body));
  };

  sortearNumero = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.bingoService.sortearNumero(lerIdInteiro(req.params.id), req.body));
  };

  excluir = async (req: Request, res: Response): Promise<void> => {
    await this.bingoService.excluir(lerIdInteiro(req.params.id));
    res.status(204).send();
  };
}
