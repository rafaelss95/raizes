import { personOf } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';

const LONGEST_SHORT_NAME = 15;

enum ChipColumns {
  ONE = 'one',
  TWO = 'two',
}

export function chipHtml(id: string, name: string): string {
  return `<button class="chip" type="button" data-go-to="${id}">${escapedHtml(name)}</button>`;
}

export function chipsHtml(ids: ReadonlyArray<string>): string {
  const names = ids.map((id) => personOf(id).name);
  const areShort = names.length > 1 && names.every((name) => name.length <= LONGEST_SHORT_NAME);
  const chips = ids.map((id) => chipHtml(id, personOf(id).name));
  return groupHtml(chips, areShort ? ChipColumns.TWO : ChipColumns.ONE);
}

export function rowsHtml(chips: ReadonlyArray<string>): string {
  return groupHtml(chips, ChipColumns.ONE);
}

function groupHtml(chips: ReadonlyArray<string>, columns: ChipColumns): string {
  return `<div class="chips" data-columns="${columns}">${chips.join('')}</div>`;
}
