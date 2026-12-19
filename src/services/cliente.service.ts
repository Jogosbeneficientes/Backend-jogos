import { Db } from '../config/database';
import { AtualizarClienteDTO, CriarClienteDTO, ParticipanteDTO } from '../dtos/cliente.dto';
import { Cliente } from '../models/cliente.model';
import { ClienteRepository, NovoCliente } from '../repositories/cliente.repository';
import { PedidoRepository } from '../repositories/pedido.repository';
import { AppError } from '../utils/AppError';
import { cpfValido, emailValido, somenteDigitos, telefoneValido } from '../utils/documentos';
import { Paginado, Paginacao } from '../utils/paginacao';
import { Validador } from '../utils/validador';

export class ClienteService {
  constructor(
    private clienteRepository: ClienteRepository,
    private pedidoRepository: PedidoRepository
  ) {}

  private validarCampos(dados: Partial<CriarClienteDTO>, obrigatorioNome: boolean): Partial<NovoCliente> {
    const v = new Validador();
    const nome = v.texto('nome', dados.nome, { obrigatorio: obrigatorioNome, max: 120 });
    const telefone = v.texto('telefone', dados.telefone, { obrigatorio: false, max: 20 });
    const cpf = v.texto('cpf', dados.cpf, { obrigatorio: false, max: 14 });
    const email = v.texto('email', dados.email, { obrigatorio: false, max: 254 });

    if (telefone && !telefoneValido(telefone)) v.falhar('telefone', 'Informe DDD + número (10 ou 11 dígitos).');
    if (cpf && !cpfValido(cpf)) v.falhar('cpf', 'CPF inválido.');
    if (email && !emailValido(email)) v.falhar('email', 'E-mail inválido.');
    v.validar();

    return {
      ...(nome !== undefined ? { nome } : {}),
      ...(telefone ? { telefone: somenteDigitos(telefone) } : {}),
      ...(cpf ? { cpf: somenteDigitos(cpf) } : {}),
      ...(email ? { email: email.toLowerCase() } : {}),
    };
  }

  async criar(dados: CriarClienteDTO): Promise<Cliente> {
    const campos = this.validarCampos(dados, true) as NovoCliente;
    await this.garantirUnicidade(campos);
    return this.clienteRepository.criar(campos);
  }

  async listar(busca: string | undefined, paginacao: Paginacao): Promise<Paginado<Cliente>> {
    return this.clienteRepository.listar(busca, paginacao);
  }

  async buscarPorId(id: number): Promise<Cliente> {
    const cliente = await this.clienteRepository.buscarPorId(id);
    if (!cliente) {
      throw new AppError('Cliente não encontrado.', 404, 'CLIENTE_NAO_ENCONTRADO');
    }
    return cliente;
  }

  async atualizar(id: number, dados: AtualizarClienteDTO): Promise<Cliente> {
    await this.buscarPorId(id);
    const campos = this.validarCampos(dados, false);
    await this.garantirUnicidade(campos, id);

    const atualizado = await this.clienteRepository.atualizar(id, campos);
    if (!atualizado) {
      throw new AppError('Cliente não encontrado.', 404, 'CLIENTE_NAO_ENCONTRADO');
    }
    return atualizado;
  }

  async excluir(id: number): Promise<void> {
    await this.buscarPorId(id);
    // Pedido.usuarioId não tem FK no schema: validamos aqui para não deixar pedidos órfãos.
    if (await this.pedidoRepository.existePedidoDoParticipante(id)) {
      throw new AppError('Não é possível excluir um participante que possui pedidos.', 409, 'CLIENTE_COM_PEDIDOS');
    }
    await this.clienteRepository.excluir(id);
  }

  /**
   * Compra sem login (como na tela de Pagamento do protótipo): o participante informado no pedido
   * vira um Cliente. Reaproveita o cadastro se o e-mail já existir, ou se telefone + nome baterem.
   */
  async obterOuCriarParticipante(participante: ParticipanteDTO, tx: Db): Promise<Cliente> {
    const v = new Validador();
    const nome = v.texto('participante.nome', participante?.nome, { max: 120 });
    const contato = v.texto('participante.contato', participante?.contato, { max: 254 });
    const cpf = v.texto('participante.cpf', participante?.cpf, { obrigatorio: true, max: 14 });
    if (cpf && !cpfValido(cpf)) v.falhar('participante.cpf', 'Informe um CPF válido.');
    v.validar();
    const cpfNormalizado = somenteDigitos(cpf!);

    if (emailValido(contato!)) {
      const email = contato!.toLowerCase();
      const existente = await this.clienteRepository.buscarPorEmail(email, tx);
      if (existente) return this.associarCpf(existente, cpfNormalizado, tx);
      await this.garantirCpfDisponivel(cpfNormalizado, undefined, tx);
      return this.clienteRepository.criar({ nome: nome!, email, cpf: cpfNormalizado }, tx);
    }

    if (telefoneValido(contato!)) {
      const telefone = somenteDigitos(contato!);
      const existente = await this.clienteRepository.buscarPorTelefoneENome(telefone, nome!, tx);
      if (existente) return this.associarCpf(existente, cpfNormalizado, tx);
      await this.garantirCpfDisponivel(cpfNormalizado, undefined, tx);
      return this.clienteRepository.criar({ nome: nome!, telefone, cpf: cpfNormalizado }, tx);
    }

    throw new AppError('Dados inválidos.', 400, 'VALIDACAO', {
      'participante.contato': 'Informe um e-mail válido ou um telefone com DDD.',
    });
  }

  private async associarCpf(cliente: Cliente, cpf: string, tx: Db): Promise<Cliente> {
    if (cliente.cpf) {
      if (cliente.cpf !== cpf) {
        throw new AppError(
          'O CPF informado não corresponde ao cadastro deste participante.',
          409,
          'PARTICIPANTE_CPF_DIVERGENTE'
        );
      }
      return cliente;
    }

    await this.garantirCpfDisponivel(cpf, cliente.id, tx);
    const atualizado = await this.clienteRepository.atualizar(cliente.id, { cpf }, tx);
    if (!atualizado) {
      throw new AppError('Participante não encontrado.', 404, 'CLIENTE_NAO_ENCONTRADO');
    }
    return atualizado;
  }

  private async garantirCpfDisponivel(cpf: string, ignorarId: number | undefined, tx: Db): Promise<void> {
    const outro = await this.clienteRepository.buscarPorCpf(cpf, tx);
    if (outro && outro.id !== ignorarId) {
      throw new AppError('Já existe um participante com este CPF.', 409, 'CLIENTE_DUPLICADO');
    }
  }

  private async garantirUnicidade(campos: Partial<NovoCliente>, ignorarId?: number): Promise<void> {
    if (campos.email) {
      const outro = await this.clienteRepository.buscarPorEmail(campos.email);
      if (outro && outro.id !== ignorarId) {
        throw new AppError('Já existe um cliente com este e-mail.', 409, 'CLIENTE_DUPLICADO', { email: 'Já cadastrado.' });
      }
    }
    if (campos.cpf) {
      const outro = await this.clienteRepository.buscarPorCpf(campos.cpf);
      if (outro && outro.id !== ignorarId) {
        throw new AppError('Já existe um cliente com este CPF.', 409, 'CLIENTE_DUPLICADO', { cpf: 'Já cadastrado.' });
      }
    }
  }
}
