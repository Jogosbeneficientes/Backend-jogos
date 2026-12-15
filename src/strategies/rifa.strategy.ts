import { Db } from '../config/database';
import { LIMITES } from '../config/env';
import { ItemPedido, Pedido } from '../models/pedido.model';
import { StatusRifa } from '../models/rifa.model';
import { NumeroRifaRepository } from '../repositories/numero-rifa.repository';
import { RifaRepository } from '../repositories/rifa.repository';
import { AppError } from '../utils/AppError';
import { Validador } from '../utils/validador';
import { ContextoMontagem, EstrategiaPedido, ResultadoMontagem } from './estrategia-pedido';

export class RifaPedidoStrategy implements EstrategiaPedido {
  readonly tipo = 'rifa' as const;

  constructor(
    private rifaRepository: RifaRepository,
    private numeroRifaRepository: NumeroRifaRepository
  ) {}

  async montar({ tx, dto, participante, agora, expiraEm }: ContextoMontagem): Promise<ResultadoMontagem> {
    const rifa = await this.rifaRepository.buscarPorId(dto.campanhaId, tx);
    if (!rifa) {
      throw new AppError('Rifa não encontrada.', 404, 'RIFA_NAO_ENCONTRADA');
    }
    if (rifa.status !== StatusRifa.ATIVA || rifa.dataSorteio <= agora) {
      throw new AppError('Esta rifa não está mais aberta para compra.', 422, 'RIFA_ENCERRADA');
    }

    const v = new Validador();
    const numeros = v.listaInteiros('numeros', dto.numeros, {
      min: 1,
      max: rifa.quantidadeNumeros,
      tamanhoMax: LIMITES.MAX_ITENS_POR_PEDIDO,
    });
    v.validar();

    // Reserva atômica: se qualquer número já estiver reservado/vendido, a contagem diverge
    // e a transação inteira é desfeita (nenhum número fica preso).
    const reservados = await this.numeroRifaRepository.reservar(
      rifa.id,
      numeros,
      participante.id,
      expiraEm,
      agora,
      tx
    );
    if (reservados !== numeros.length) {
      throw new AppError(
        'Um ou mais números escolhidos já foram reservados ou vendidos. Atualize a grade e escolha outros.',
        409,
        'NUMERO_INDISPONIVEL'
      );
    }

    const ordenados = [...numeros].sort((a, b) => a - b);
    return {
      // O preço vem SEMPRE do cadastro da rifa, nunca do front-end.
      valorTotal: rifa.valorNumero * ordenados.length,
      itens: [
        {
          tipo: 'rifa',
          referenciaId: rifa.id,
          quantidade: ordenados.length,
          valorUnitario: rifa.valorNumero,
          numerosSelecionados: ordenados,
        },
      ],
    };
  }

  async confirmar(tx: Db, pedido: Pedido, item: ItemPedido): Promise<void> {
    const vendidos = await this.numeroRifaRepository.confirmarVenda(
      item.referenciaId,
      item.numerosSelecionados,
      pedido.usuarioId,
      tx
    );
    if (vendidos !== item.numerosSelecionados.length) {
      throw new AppError('A reserva dos números não existe mais.', 409, 'RESERVA_PERDIDA');
    }
  }

  async liberar(tx: Db, pedido: Pedido, item: ItemPedido): Promise<void> {
    await this.numeroRifaRepository.liberar(item.referenciaId, item.numerosSelecionados, pedido.usuarioId, tx);
  }
}
