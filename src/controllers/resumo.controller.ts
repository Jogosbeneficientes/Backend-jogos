import { Request, Response } from 'express';
import { ResumoService } from '../services/resumo.service';

export class ResumoController {
  constructor(private resumoService: ResumoService) {}

  obter = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.resumoService.obter());
  };
}
