import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

/**
 * Formato de erro do documento da API:
 * { "erro": { "codigo", "mensagem", "campos" } }
 */
export function errorMiddleware(error: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      erro: { codigo: error.codigo, mensagem: error.message, campos: error.campos },
    });
    return;
  }

  // JSON malformado enviado pelo cliente
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      erro: { codigo: 'JSON_INVALIDO', mensagem: 'O corpo da requisição não é um JSON válido.' },
    });
    return;
  }

  console.error('Erro não tratado na API:', error);
  res.status(500).json({
    erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro interno do servidor. Tente novamente mais tarde.' },
  });
}
