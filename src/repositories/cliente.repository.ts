import { Cliente as ClientePrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { Cliente } from '../models/cliente.model';
import { Paginado, Paginacao } from '../utils/paginacao';
import { AppError } from '../utils/AppError';
import { ehErroPrisma } from '../utils/prisma-erros';

export type NovoCliente = Omit<Cliente, 'id' | 'dataCriacao'>;

export class ClienteRepository {
  private mapearParaDominio(c: ClientePrisma): Cliente {
    return {
      id: c.id,
      nome: c.nome,
      telefone: c.telefone ?? undefined,
      cpf: c.cpf ?? undefined,
      email: c.email ?? undefined,
      dataCriacao: c.dataCriacao,
    };
  }

  async criar(dados: NovoCliente, tx?: Db): Promise<Cliente> {
    try {
      const c = await (tx ?? prisma).cliente.create({ data: dados });
      return this.mapearParaDominio(c);
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2002')) {
        throw new AppError('CPF ou e-mail já cadastrado.', 409, 'CLIENTE_DUPLICADO');
      }
      throw erro;
    }
  }

  async listar(busca: string | undefined, paginacao: Paginacao): Promise<Paginado<Cliente>> {
    const termo = busca?.trim();
    const where = termo
      ? {
          OR: [
            { nome: { contains: termo, mode: 'insensitive' as const } },
            { telefone: { contains: termo } },
            { email: { contains: termo, mode: 'insensitive' as const } },
            { cpf: { contains: termo } },
          ],
        }
      : {};

    const [total, clientes] = await Promise.all([
      prisma.cliente.count({ where }),
      prisma.cliente.findMany({ where, orderBy: { nome: 'asc' }, skip: paginacao.skip, take: paginacao.limite }),
    ]);
    return { dados: clientes.map((c) => this.mapearParaDominio(c)), total };
  }

  async buscarPorId(id: number, tx?: Db): Promise<Cliente | null> {
    const c = await (tx ?? prisma).cliente.findUnique({ where: { id } });
    return c ? this.mapearParaDominio(c) : null;
  }

  async buscarPorIds(ids: number[]): Promise<Cliente[]> {
    if (ids.length === 0) return [];
    const clientes = await prisma.cliente.findMany({ where: { id: { in: ids } } });
    return clientes.map((c) => this.mapearParaDominio(c));
  }

  async buscarPorEmail(email: string, tx?: Db): Promise<Cliente | null> {
    const c = await (tx ?? prisma).cliente.findUnique({ where: { email } });
    return c ? this.mapearParaDominio(c) : null;
  }

  async buscarPorCpf(cpf: string, tx?: Db): Promise<Cliente | null> {
    const c = await (tx ?? prisma).cliente.findUnique({ where: { cpf } });
    return c ? this.mapearParaDominio(c) : null;
  }

  async buscarPorTelefoneENome(telefone: string, nome: string, tx?: Db): Promise<Cliente | null> {
    const c = await (tx ?? prisma).cliente.findFirst({
      where: { telefone, nome: { equals: nome, mode: 'insensitive' } },
    });
    return c ? this.mapearParaDominio(c) : null;
  }

  async atualizar(id: number, dados: Partial<NovoCliente>, tx?: Db): Promise<Cliente | null> {
    try {
      const c = await (tx ?? prisma).cliente.update({ where: { id }, data: dados });
      return this.mapearParaDominio(c);
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return null;
      if (ehErroPrisma(erro, 'P2002')) {
        throw new AppError('CPF ou e-mail já cadastrado.', 409, 'CLIENTE_DUPLICADO');
      }
      throw erro;
    }
  }

  async excluir(id: number): Promise<boolean> {
    try {
      await prisma.cliente.delete({ where: { id } });
      return true;
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return false;
      throw erro;
    }
  }
}
