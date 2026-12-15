import { Prisma } from '@prisma/client';

/**
 * A API trabalha com dinheiro em CENTAVOS (inteiro), conforme o documento da API.
 * O banco guarda Decimal(10,2) em reais. Estas funções fazem a conversão nas bordas
 * (repositories), evitando erros de ponto flutuante nas regras de negócio.
 */
export function decimalParaCentavos(valor: Prisma.Decimal | number | string): number {
  return new Prisma.Decimal(valor).mul(100).toDecimalPlaces(0).toNumber();
}

export function centavosParaDecimal(centavos: number): Prisma.Decimal {
  return new Prisma.Decimal(centavos).div(100);
}
