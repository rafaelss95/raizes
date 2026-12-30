import { escapedHtml } from '#source/client/page/dom';

export function detailLineHtml(label: string, valueHtml: string): string {
  return `<div class="detail-line"><div class="detail-label">${escapedHtml(label)}</div><div class="detail-value">${valueHtml}</div></div>`;
}
