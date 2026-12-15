import { Prisma, PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

// Singleton do PrismaClient para evitar múltiplas instâncias com hot-reload
export const prisma =
  global.__prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

/** Cliente Prisma "normal" ou o de dentro de uma transação. */
export type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Abstrai a abertura de transações. Os services dependem desta classe
 * (e não do Prisma) para executar blocos atômicos (DIP).
 */
export class TransactionRunner {
  executar<T>(trabalho: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(trabalho, { timeout: 20_000 });
  }
}
