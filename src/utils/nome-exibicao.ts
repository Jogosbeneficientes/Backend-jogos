/**
 * Mascara o nome para exibição pública (LGPD): "Maria Aparecida da Silva" -> "Maria S."
 */
export function nomeParaExibicao(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'Participante';
  if (partes.length === 1) return partes[0];
  const ultimo = partes[partes.length - 1];
  return `${partes[0]} ${ultimo.charAt(0).toUpperCase()}.`;
}
