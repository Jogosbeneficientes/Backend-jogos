import { TipoPedido } from '../models/pedido.model';
import { AppError } from '../utils/AppError';
import { EstrategiaPedido } from './estrategia-pedido';

export class EstrategiasPedido {
  private mapa = new Map<TipoPedido, EstrategiaPedido>();

  constructor(estrategias: EstrategiaPedido[]) {
    estrategias.forEach((e) => this.mapa.set(e.tipo, e));
  }

  obter(tipo: TipoPedido): EstrategiaPedido {
    const estrategia = this.mapa.get(tipo);
    if (!estrategia) {
      throw new AppError(`Tipo de pedido não suportado: ${tipo}.`, 400, 'TIPO_INVALIDO');
    }
    return estrategia;
  }
}
