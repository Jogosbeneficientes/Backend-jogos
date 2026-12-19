import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';
import type { PapelUsuario } from '../@types/express';

function isAdminPayload(payload: string | JwtPayload): payload is JwtPayload & { id: number; papel: PapelUsuario; exp: number } {
  return typeof payload !== 'string'
    && typeof payload.id === 'number'
    && Number.isSafeInteger(payload.id)
    && payload.id > 0
    && typeof payload.exp === 'number'
    && payload.exp > Math.floor(Date.now() / 1000)
    && payload.papel === 'admin';
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError('Token de autenticação não fornecido.', 401, 'NAO_AUTENTICADO');
  }

  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader);
  if (!match) {
    throw new AppError('Formato do token inválido. Esperado Bearer <TOKEN>.', 401, 'NAO_AUTENTICADO');
  }

  const token = match[1];
  const secret = env.adminJwtSecret;
  const issuer = env.adminJwtIssuer;
  const audience = env.adminJwtAudience;

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer,
      audience,
      maxAge: '12h',
    });
    if (!isAdminPayload(decoded)) {
      throw new AppError('Token administrativo inválido.', 401, 'TOKEN_INVALIDO');
    }
    req.usuario = { id: decoded.id, papel: decoded.papel };
    return next();
  } catch (error) {
    if (error instanceof AppError) throw error;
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
