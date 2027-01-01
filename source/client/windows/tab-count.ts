import { groupedNumber } from '@rafaelss95/toolkit/counted-text';

export function tabCountHtml(count: number): string {
  return count === 0 ? '' : ` <span class="tab-count">${groupedNumber(count)}</span>`;
}
