import { Db } from '../config/database';
import { LIMITES } from '../config/env';
import { ItemPedido, Pedido } from '../models/pedido.model';
import { StatusDoacao, StatusVaquinha } from '../models/vaquinha.model';
import { DoacaoRepository } from '../repositories/doacao.repository';
import { VaquinhaRepository } from '../repositories/vaquinha.repository';
import { AppError } from '../utils/AppError';
import { nomeParaExibicao } from '../utils/nome-exibicao';
import { Validador } from '../utils/validador';
import { ContextoMontagem, EstrategiaPedido, ResultadoMontagem } from './estrategia-pedido';

/**
 * Vaquinha não tem estoque: o "item reservado" é a própria Doacao em status "pendente".
 * O id dela fica em ItemPedido.numerosSelecionados[0], já que o schema não liga Doacao a Pedido.
 */
export class VaquinhaPedidoStrategy implements EstrategiaPedido {
  readonly tipo = 'vaquinha' as const;

  constructor(
    private vaquinhaRepository: VaquinhaRepository,
    private doacaoRepository: DoacaoRepository
  ) {}

  async montar({ tx, dto, participante, agora }: ContextoMontagem): Promise<ResultadoMontagem> {
    const vaquinha = await this.vaquinhaRepository.buscarPorId(dto.campanhaId, tx);
    if (!vaquinha) {
      throw new AppError('Vaquinha não encontrada.', 404, 'VAQUINHA_NAO_ENCONTRADA');
    }
    const iniciou = vaquinha.dataInicio <= agora;
    const naoEncerrou = !vaquinha.dataFim || vaquinha.dataFim > agora;
    if (vaquinha.status !== StatusVaquinha.ATIVA || !iniciou || !naoEncerrou) {
      throw new AppError('Esta vaquinha não está recebendo doações.', 422, 'VAQUINHA_ENCERRADA');
    }

    const v = new Validador();
    const valor = v.inteiro('valor', dto.valor, {
      min: LIMITES.VALOR_MINIMO_DOACAO_CENTAVOS,
      max: LIMITES.VALOR_MAXIMO_DOACAO_CENTAVOS,
    });
    if (dto.anonimo !== undefined && typeof dto.anonimo !== 'boolean') {
      v.falhar('anonimo', 'Deve ser verdadeiro ou falso.');
    }
    v.validar();

    const anonima = dto.anonimo === true;
    const doacao = await this.doacaoRepository.criar(
      {
        vaquinhaId: vaquinha.id,
        usuarioId: participante.id,
        nomeDoadorExibicao: anonima ? undefined : nomeParaExibicao(participante.nome),
        valor: valor!,
        anonima,
      },
      tx
    );

    return {
      valorTotal: doacao.valor,
      itens: [
        {
          tipo: 'vaquinha',
          referenciaId: vaquinha.id,
          quantidade: 1,
          valorUnitario: doacao.valor,
          numerosSelecionados: [doacao.id],
        },
      ],
    };
  }

  async confirmar(tx: Db, _pedido: Pedido, item: ItemPedido): Promise<void> {
    const confirmadas = await this.doacaoRepository.atualizarStatusSePendente(
      item.numerosSelecionados,
      StatusDoacao.PAGO,
      tx
    );
    if (confirmadas !== item.numerosSelecionados.length) {
      throw new AppError('A doação não está mais pendente.', 409, 'RESERVA_PERDIDA');
    }
    await this.vaquinhaRepository.incrementarArrecadado(item.referenciaId, item.valorUnitario * item.quantidade, tx);
  }

  async liberar(tx: Db, _pedido: Pedido, item: ItemPedido, motivo: 'cancelado' | 'expirado'): Promise<void> {
    await this.doacaoRepository.atualizarStatusSePendente(
      item.numerosSelecionados,
      motivo === 'expirado' ? StatusDoacao.EXPIRADO : StatusDoacao.CANCELADO,
      tx
    );
  }
}
