import type { Godparent, Person } from '#source/client/family/family-types';
import { godchildrenOf, godparentName } from '#source/client/family/godparents';
import { escapedHtml } from '#source/client/page/dom';
import { chipHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { godparentRemark, godparentTexts } from '#source/client/texts/godparent-texts';

export function godchildLines(person: Person): ReadonlyArray<string> {
  return linesOf(godparentTexts.godchildren, godchildrenOf(person), escapedHtml);
}

export function godparentLines({ godparents = [] }: Person): ReadonlyArray<string> {
  return linesOf(godparentTexts.godparents, godparents, outsiderHtml);
}

function godparentHtml(godparent: Godparent, writtenHtml: NameHtml): string {
  const { personId } = godparent;
  const name = godparentName(godparent);
  const remark = godparentRemark(godparent);
  const nameHtml = personId == null ? writtenHtml(name) : chipHtml(personId, name);
  const remarkHtml =
    remark.length === 0 ? '' : `<div class="link-reason">${escapedHtml(remark)}</div>`;
  return `<li>${nameHtml}${remarkHtml}</li>`;
}

function linesOf(
  label: string,
  godparents: ReadonlyArray<Godparent>,
  writtenHtml: NameHtml,
): ReadonlyArray<string> {
  const items = godparents.map((godparent) => godparentHtml(godparent, writtenHtml));
  return items.length === 0
    ? []
    : [detailLineHtml(label, `<ul class="godparents">${items.join('')}</ul>`)];
}

function outsiderHtml(name: string): string {
  const text = escapedHtml(name);
  return `<button class="chip" type="button" data-godparent="${text}">${text}</button>`;
}

type NameHtml = (name: string) => string;
