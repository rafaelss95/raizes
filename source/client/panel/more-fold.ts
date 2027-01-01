import { panelCopy } from '#source/client/texts/panel-texts';

export function moreFoldHtml(count: number, html: string): string {
  return count === 0
    ? ''
    : `<details><summary class="more-toggle">${panelCopy.seeMore(count)}</summary>${html}</details>`;
}
