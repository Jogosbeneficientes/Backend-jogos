export interface Paginacao {
  pagina: number;
  limite: number;
  skip: number;
}

export interface Paginado<T> {
  dados: T[];
  total: number;
}

const LIMITE_PADRAO = 20;
const LIMITE_MAXIMO = 100;

export function lerPaginacao(query: Record<string, unknown>): Paginacao {
  const pagina = Math.max(1, parseInt(String(query.pagina ?? '1'), 10) || 1);
  const limiteBruto = parseInt(String(query.limite ?? LIMITE_PADRAO), 10) || LIMITE_PADRAO;
  const limite = Math.min(Math.max(1, limiteBruto), LIMITE_MAXIMO);
  return { pagina, limite, skip: (pagina - 1) * limite };
}
