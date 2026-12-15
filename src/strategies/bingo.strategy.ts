import { Db } from '../config/database';
import { LIMITES } from '../config/env';
import { StatusBingo } from '../models/bingo.model';
import { ItemPedido, Pedido } from '../models/pedido.model';
import { BingoRepository } from '../repositories/bingo.repository';
import { CartelaBingoRepository } from '../repositories/cartela-bingo.repository';
import { AppError } from '../utils/AppError';
import { Validador } from '../utils/validador';
import { ContextoMontagem, EstrategiaPedido, ResultadoMontagem } from './estrategia-pedido';

export class BingoPedidoStrategy implements EstrategiaPedido {
  readonly tipo = 'bingo' as const;

  constructor(
    private bingoRepository: BingoRepository,
    private cartelaRepository: CartelaBingoRepository
  ) {}

  async montar({ tx, dto, participante, agora }: ContextoMontagem): Promise<ResultadoMontagem> {
    const bingo = await this.bingoRepository.buscarPorId(dto.campanhaId, tx);
    if (!bingo) {
      throw new AppError('Bingo não encontrado.', 404, 'BINGO_NAO_ENCONTRADO');
    }
    if (bingo.status !== StatusBingo.VENDAS_ABERTAS || bingo.dataEvento <= agora) {
      throw new AppError('As vendas de cartelas deste bingo não estão abertas.', 422, 'VENDAS_ENCERRADAS');
    }

    const v = new Validador();
    const cartelaIds = v.listaInteiros('cartelaIds', dto.cartelaIds, {
      min: 1,
      max: 2_147_483_647,
      tamanhoMax: LIMITES.MAX_ITENS_POR_PEDIDO,
    });
    v.validar();

    const reservadas = await this.cartelaRepository.reservar(bingo.id, cartelaIds, participante.id, tx);
    if (reservadas !== cartelaIds.length) {
      throw new AppError(
        'Uma ou mais cartelas já foram reservadas ou vendidas, ou não pertencem a este bingo.',
        409,
        'CARTELA_INDISPONIVEL'
      );
    }

    const ordenadas = [...cartelaIds].sort((a, b) => a - b);
    return {
      valorTotal: bingo.valorCartela * ordenadas.length,
      itens: [
        {
          tipo: 'bingo',
          referenciaId: bingo.id,
          quantidade: ordenadas.length,
          valorUnitario: bingo.valorCartela,
          numerosSelecionados: ordenadas,
        },
      ],
    };
  }

  async confirmar(tx: Db, pedido: Pedido, item: ItemPedido): Promise<void> {
    const vendidas = await this.cartelaRepository.confirmarVenda(
      item.referenciaId,
      item.numerosSelecionados,
      pedido.usuarioId,
      tx
    );
    if (vendidas !== item.numerosSelecionados.length) {
      throw new AppError('A reserva das cartelas não existe mais.', 409, 'RESERVA_PERDIDA');
    }
  }

  async liberar(tx: Db, pedido: Pedido, item: ItemPedido): Promise<void> {
    await this.cartelaRepository.liberar(item.referenciaId, item.numerosSelecionados, pedido.usuarioId, tx);
  }
}
