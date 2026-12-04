// Regra pura de período (sem Nest, sem Prisma Client, sem relógio): quem chama
// passa a data. Tudo em UTC, para não depender do fuso da máquina.

// Soma `months` meses de calendário. Se o dia não existe no mês de destino,
// trava no último dia dele (31/01 + 1 mês = 28/02, ou 29/02 em ano bissexto).
export function addCalendarMonth(date: Date, months: number): Date {
  const targetMonthIndex = date.getUTCMonth() + months;
  const lastDayOfTarget = new Date(
    Date.UTC(date.getUTCFullYear(), targetMonthIndex + 1, 0),
  ).getUTCDate();
  const result = new Date(date.getTime());
  // O dia vai para 1 antes de trocar o mês, para o setUTCMonth não estourar.
  result.setUTCDate(1);
  result.setUTCMonth(targetMonthIndex);
  result.setUTCDate(Math.min(date.getUTCDate(), lastDayOfTarget));
  return result;
}
