import { normalizeName } from '../common/normalize-name.js';

export interface DatedLine {
  name: string | null;
  subtotalCents: number;
  // Data da compra mais recente do mês que entrou nesta linha.
  lastDate: Date;
}

// CA9: da compra mais recente para a mais antiga; empate pelo nome, sem acento
// nem maiúsculas; o nome nulo (loja ausente) vem depois dos nomes.
export function orderLines(
  lines: DatedLine[],
): { name: string | null; subtotalCents: number }[] {
  return [...lines]
    .sort((a, b) => {
      const byDate = b.lastDate.getTime() - a.lastDate.getTime();
      if (byDate !== 0) return byDate;
      if (a.name === null || b.name === null) {
        return Number(a.name === null) - Number(b.name === null);
      }
      const left = normalizeName(a.name);
      const right = normalizeName(b.name);
      return left < right ? -1 : left > right ? 1 : 0;
    })
    .map(({ name, subtotalCents }) => ({ name, subtotalCents }));
}
