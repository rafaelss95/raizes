import { personOf } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';

export function chipHtml(id: string, name: string): string {
  return `<button class="chip" type="button" data-go-to="${id}">${escapedHtml(name)}</button>`;
}

export function chipsHtml(ids: ReadonlyArray<string>): string {
  const chips = ids.map((id) => chipHtml(id, personOf(id).name));
  return `<div class="chips">${chips.join('')}</div>`;
}
