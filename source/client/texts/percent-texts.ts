const COMPLETE_PERCENT = 100;
const HIGHEST_PARTIAL_PERCENT = 99;
const LOWEST_PERCENT = 1;

export function percentText(count: number, total: number): string {
  const percent = percentOf(count, total);
  return count > 0 && percent === 0 ? `menos de ${LOWEST_PERCENT}%` : `${percent}%`;
}

export function shortPercentText(count: number, total: number): string {
  const percent = percentOf(count, total);
  return count > 0 && percent === 0 ? `<${LOWEST_PERCENT}%` : `${percent}%`;
}

function percentOf(count: number, total: number): number {
  const percent = Math.round((count / total) * COMPLETE_PERCENT);
  return count < total ? Math.min(percent, HIGHEST_PARTIAL_PERCENT) : percent;
}
