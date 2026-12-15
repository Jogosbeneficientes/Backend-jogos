export type PapelUsuario = 'admin';

declare global {
  namespace Express {
    interface Request {
      usuario?: {
        id: number;
        papel: PapelUsuario;
      };
      rawBody?: Buffer;
    }
  }
}
