import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ClienteService } from '../services/cliente.service';
import { AppError } from '../utils/AppError';

test('checkout adds the validated CPF to an existing customer without one', async () => {
  const cliente: {
    id: number;
    nome: string;
    email: string;
    cpf?: string;
    dataCriacao: Date;
  } = {
    id: 8,
    nome: 'Pessoa Teste',
    email: 'teste@example.com',
    dataCriacao: new Date(),
  };
  const repository = {
    buscarPorEmail: async () => cliente,
    buscarPorCpf: async (cpf: string) => cpf === cliente.cpf ? cliente : null,
    atualizar: async (_id: number, dados: { cpf?: string }) => {
      Object.assign(cliente, dados);
      return cliente;
    },
  };
  const service = new ClienteService(repository as never, {} as never);

  const resultado = await service.obterOuCriarParticipante(
    { nome: 'Pessoa Teste', contato: 'teste@example.com', cpf: '529.982.247-25' },
    {} as never,
  );

  assert.equal(resultado.cpf, '52998224725');
});

test('checkout rejects a CPF that differs from the existing customer record', async () => {
  const repository = {
    buscarPorEmail: async () => ({
      id: 8,
      nome: 'Pessoa Teste',
      email: 'teste@example.com',
      cpf: '11144477735',
      dataCriacao: new Date(),
    }),
  };
  const service = new ClienteService(repository as never, {} as never);

  await assert.rejects(
    service.obterOuCriarParticipante(
      { nome: 'Pessoa Teste', contato: 'teste@example.com', cpf: '52998224725' },
      {} as never,
    ),
    (error: unknown) => error instanceof AppError && error.codigo === 'PARTICIPANTE_CPF_DIVERGENTE',
  );
});

test('checkout rejects missing or invalid CPF before looking up a customer', async () => {
  const repository = {
    buscarPorEmail: async () => {
      throw new Error('Customer lookup should not run for invalid CPF');
    },
  };
  const service = new ClienteService(repository as never, {} as never);

  for (const cpf of [undefined, '11111111111']) {
    await assert.rejects(
      service.obterOuCriarParticipante(
        { nome: 'Pessoa Teste', contato: 'teste@example.com', cpf } as never,
        {} as never,
      ),
      (error: unknown) => error instanceof AppError && error.statusCode === 400 && error.codigo === 'VALIDACAO',
    );
  }
});
