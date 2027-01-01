import type { Godparent, Person } from '#source/client/family/family-types';
import type { GodparentGroup } from '#source/client/family/godparent-groups';
import { godparentGroups } from '#source/client/family/godparent-groups';
import { godchildrenOf, godparentName } from '#source/client/family/godparents';
import { escapedHtml } from '#source/client/page/dom';
import { chipHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { godparentRemark, godparentTexts } from '#source/client/texts/godparent-texts';

export function godchildLines(person: Person): ReadonlyArray<string> {
  const items = godchildrenOf(person).map(
    (godchild) => `<li>${godparentHtml(godchild, escapedHtml)}</li>`,
  );
  return linesOf(godparentTexts.godchildren, items);
}

export function godparentLines({ godparents = [] }: Person): ReadonlyArray<string> {
  return linesOf(
    godparentTexts.godparents,
    godparentGroups(godparents).map((group) => groupHtml(group)),
  );
}

function godparentHtml(godparent: Godparent, writtenHtml: NameHtml): string {
  const { personId } = godparent;
  const name = godparentName(godparent);
  const remark = godparentRemark(godparent);
  const nameHtml = personId == null ? writtenHtml(name) : chipHtml(personId, name);
  const remarkHtml =
    remark.length === 0 ? '' : `<div class="link-reason">${escapedHtml(remark)}</div>`;
  return `<div>${nameHtml}${remarkHtml}</div>`;
}

function groupHtml({ isCouple, members }: GodparentGroup): string {
  const names = members.map((member) => godparentHtml(member, outsiderHtml)).join('');
  const couple = isCouple ? `<div class="link-reason">${godparentTexts.couple}</div>` : '';
  return `<li class="godparent-group">${names}${couple}</li>`;
}

function linesOf(label: string, items: ReadonlyArray<string>): ReadonlyArray<string> {
  return items.length === 0
    ? []
    : [detailLineHtml(label, `<ul class="godparents">${items.join('')}</ul>`)];
}

function outsiderHtml(name: string): string {
  const text = escapedHtml(name);
  return `<button class="chip" type="button" data-godparent="${text}">${text}</button>`;
}

type NameHtml = (name: string) => string;
