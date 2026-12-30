import { personOf } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';

export function chipsHtml(ids: ReadonlyArray<string>): string {
  const chips = ids.map(
    (id) =>
      `<button class="chip" type="button" data-go-to="${id}">${escapedHtml(personOf(id).name)}</button>`,
  );
  return `<div class="chips">${chips.join('')}</div>`;
}
