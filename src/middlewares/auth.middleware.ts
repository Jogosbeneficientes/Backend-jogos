import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';
import { PapelUsuario } from '../@types/express';

interface TokenPayload {
  id: number;
  papel: PapelUsuario;
  iat: number;
  exp: number;
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError('Token de autenticação não fornecido.', 401, 'NAO_AUTENTICADO');
  }

  const [, token] = authHeader.split(' ');
  if (!token) {
    throw new AppError('Formato do token inválido. Esperado Bearer <TOKEN>.', 401, 'NAO_AUTENTICADO');
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as TokenPayload;
    req.usuario = { id: decoded.id, papel: decoded.papel };
    return next();
  } catch {
    throw new AppError('Token inválido ou expirado.', 401, 'TOKEN_INVALIDO');
  }
}

export function requireRole(papeisPermitidos: PapelUsuario[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.usuario) {
      throw new AppError('Usuário não autenticado.', 401, 'NAO_AUTENTICADO');
    }
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      throw new AppError('Acesso não autorizado para o papel do usuário.', 403, 'ACESSO_NEGADO');
    }
    return next();
  };
}
