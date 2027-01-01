const COMPLETE_PERCENT = 100;
const HIGHEST_PARTIAL_PERCENT = 99;
const LOWEST_PERCENT = 1;
const LOWEST_TENTH = 0.1;
const TENTHS = 10;

export function percentText(count: number, total: number): string {
  const percent = percentOf(count, total);
  return count > 0 && percent === 0 ? `menos de ${LOWEST_PERCENT}%` : `${percent}%`;
}

export function sharePercentText(share: number): string {
  const percent = Math.round(share * COMPLETE_PERCENT * TENTHS) / TENTHS;
  return share > 0 && percent === 0
    ? `menos de ${LOWEST_TENTH.toLocaleString('pt-BR')}%`
    : `${percent.toLocaleString('pt-BR')}%`;
}

export function shortPercentText(count: number, total: number): string {
  const percent = percentOf(count, total);
  return count > 0 && percent === 0 ? `<${LOWEST_PERCENT}%` : `${percent}%`;
}

function percentOf(count: number, total: number): number {
  const percent = Math.round((count / total) * COMPLETE_PERCENT);
  return count < total ? Math.min(percent, HIGHEST_PARTIAL_PERCENT) : percent;
}
