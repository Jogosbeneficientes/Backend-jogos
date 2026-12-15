import { LIMITES } from '../config/env';

export type PremioBingo = 'quadra' | 'linha' | 'cartela_cheia';

const COLUNAS = 5;
const LINHAS = 3;

/**
 * Gera uma cartela: 3 linhas x 5 colunas = 15 números únicos entre 1 e 75.
 * Cada coluna c recebe 3 números do intervalo [c*15+1, c*15+15] (padrão B-I-N-G-O de 75 bolas).
 * Retorno em ordem de leitura por linha: [l0c0..l0c4, l1c0..l1c4, l2c0..l2c4].
 */
export function gerarCartela(sorteio: () => number = Math.random): number[] {
  const porColuna: number[][] = [];
  for (let c = 0; c < COLUNAS; c++) {
    const faixa = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1);
    // Fisher-Yates parcial: embaralha e pega 3
    for (let i = faixa.length - 1; i > 0; i--) {
      const j = Math.floor(sorteio() * (i + 1));
      [faixa[i], faixa[j]] = [faixa[j], faixa[i]];
    }
    porColuna.push(faixa.slice(0, LINHAS).sort((a, b) => a - b));
  }

  const numeros: number[] = [];
  for (let l = 0; l < LINHAS; l++) {
    for (let c = 0; c < COLUNAS; c++) {
      numeros.push(porColuna[c][l]);
    }
  }
  return numeros;
}

/** Gera N cartelas distintas entre si. */
export function gerarCartelasUnicas(quantidade: number, sorteio: () => number = Math.random): number[][] {
  const vistas = new Set<string>();
  const cartelas: number[][] = [];
  let tentativas = 0;
  while (cartelas.length < quantidade) {
    if (++tentativas > quantidade * 20) {
      throw new Error('Não foi possível gerar cartelas únicas suficientes.');
    }
    const cartela = gerarCartela(sorteio);
    const chave = cartela.join('-');
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    cartelas.push(cartela);
  }
  return cartelas;
}

/**
 * Melhor prêmio que a cartela atingiu com os números sorteados até agora:
 *  - cartela_cheia: os 15 números
 *  - linha: 5 de 5 em alguma linha
 *  - quadra: 4 de 5 em alguma linha
 */
export function avaliarCartela(numeros: number[], sorteados: number[]): PremioBingo | null {
  if (numeros.length !== LIMITES.NUMEROS_POR_CARTELA) return null;
  const saiu = new Set(sorteados);
  const marcados = numeros.map((n) => saiu.has(n));

  if (marcados.every(Boolean)) return 'cartela_cheia';

  let melhorLinha = 0;
  for (let l = 0; l < LINHAS; l++) {
    const acertos = marcados.slice(l * COLUNAS, (l + 1) * COLUNAS).filter(Boolean).length;
    melhorLinha = Math.max(melhorLinha, acertos);
  }
  if (melhorLinha === COLUNAS) return 'linha';
  if (melhorLinha === COLUNAS - 1) return 'quadra';
  return null;
}
