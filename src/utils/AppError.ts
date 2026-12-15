export class AppError extends Error {
  public readonly statusCode: number;
  public readonly codigo: string;
  public readonly campos?: Record<string, string>;

  constructor(
    message: string,
    statusCode = 400,
    codigo = 'ERRO_REQUISICAO',
    campos?: Record<string, string>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.campos = campos;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
