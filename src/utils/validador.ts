import { AppError } from './AppError';

interface OpcoesTexto {
  obrigatorio?: boolean;
  max?: number;
}

interface OpcoesInteiro {
  obrigatorio?: boolean;
  min?: number;
  max?: number;
}

interface OpcoesData {
  obrigatorio?: boolean;
  futura?: boolean;
}

/**
 * Acumula erros de validação por campo e lança um único AppError 400
 * no formato { erro: { codigo, mensagem, campos } } definido no documento da API.
 */
export class Validador {
  private erros: Record<string, string> = {};

  texto(campo: string, valor: unknown, opcoes: OpcoesTexto = {}): string | undefined {
    const { obrigatorio = true, max = 255 } = opcoes;
    if (valor === undefined || valor === null || valor === '') {
      if (obrigatorio) this.falhar(campo, 'Campo obrigatório.');
      return undefined;
    }
    if (typeof valor !== 'string' || !valor.trim()) {
      this.falhar(campo, 'Deve ser um texto não vazio.');
      return undefined;
    }
    const limpo = valor.trim();
    if (limpo.length > max) {
      this.falhar(campo, `Deve ter no máximo ${max} caracteres.`);
      return undefined;
    }
    return limpo;
  }

  inteiro(campo: string, valor: unknown, opcoes: OpcoesInteiro = {}): number | undefined {
    const { obrigatorio = true, min, max } = opcoes;
    if (valor === undefined || valor === null) {
      if (obrigatorio) this.falhar(campo, 'Campo obrigatório.');
      return undefined;
    }
    if (typeof valor !== 'number' || !Number.isInteger(valor)) {
      this.falhar(campo, 'Deve ser um número inteiro.');
      return undefined;
    }
    if (min !== undefined && valor < min) {
      this.falhar(campo, `Deve ser maior ou igual a ${min}.`);
      return undefined;
    }
    if (max !== undefined && valor > max) {
      this.falhar(campo, `Deve ser menor ou igual a ${max}.`);
      return undefined;
    }
    return valor;
  }

  data(campo: string, valor: unknown, opcoes: OpcoesData = {}): Date | undefined {
    const { obrigatorio = true, futura = false } = opcoes;
    if (valor === undefined || valor === null || valor === '') {
      if (obrigatorio) this.falhar(campo, 'Campo obrigatório.');
      return undefined;
    }
    const data = typeof valor === 'string' ? new Date(valor) : null;
    if (!data || Number.isNaN(data.getTime())) {
      this.falhar(campo, 'Data inválida. Use o formato ISO 8601.');
      return undefined;
    }
    if (futura && data.getTime() <= Date.now()) {
      this.falhar(campo, 'A data deve estar no futuro.');
      return undefined;
    }
    return data;
  }

  url(campo: string, valor: unknown, obrigatorio = false): string | undefined {
    const texto = this.texto(campo, valor, { obrigatorio, max: 500 });
    if (!texto) return undefined;
    try {
      const url = new URL(texto);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error();
      return texto;
    } catch {
      this.falhar(campo, 'URL inválida.');
      return undefined;
    }
  }

  listaInteiros(campo: string, valor: unknown, opcoes: { min: number; max: number; tamanhoMax: number }): number[] {
    if (!Array.isArray(valor) || valor.length === 0) {
      this.falhar(campo, 'Informe ao menos um item.');
      return [];
    }
    if (valor.length > opcoes.tamanhoMax) {
      this.falhar(campo, `Máximo de ${opcoes.tamanhoMax} itens por pedido.`);
      return [];
    }
    const itens: number[] = [];
    for (const item of valor) {
      if (typeof item !== 'number' || !Number.isInteger(item) || item < opcoes.min || item > opcoes.max) {
        this.falhar(campo, `Todos os itens devem ser inteiros entre ${opcoes.min} e ${opcoes.max}.`);
        return [];
      }
      itens.push(item);
    }
    if (new Set(itens).size !== itens.length) {
      this.falhar(campo, 'Não repita itens na lista.');
      return [];
    }
    return itens;
  }

  falhar(campo: string, mensagem: string): void {
    if (!this.erros[campo]) this.erros[campo] = mensagem;
  }

  validar(): void {
    if (Object.keys(this.erros).length > 0) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', this.erros);
    }
  }
}

export function lerIdInteiro(valor: unknown, campo = 'id'): number {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0) {
    throw new AppError(`Parâmetro ${campo} inválido.`, 400, 'VALIDACAO', { [campo]: 'Deve ser um inteiro positivo.' });
  }
  return numero;
}
