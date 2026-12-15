import { Prisma } from '@prisma/client';

export function ehErroPrisma(erro: unknown, codigo: 'P2002' | 'P2025'): boolean {
  return erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === codigo;
}
