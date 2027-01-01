import type { GodparentBaptism } from '#source/client/godparents/godparent-baptisms';
import { isGuest } from '#source/client/family/family-store';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { documentCardHtml } from '#source/client/scenes/documents/document-cards';
import { godparentWindowTexts } from '#source/client/texts/godparent-window-texts';

export function godparentHtml(baptisms: ReadonlyArray<GodparentBaptism>): string {
  const name = baptisms.at(0)?.name ?? '';
  const caution =
    baptisms.length > 1
      ? `<p class="godparent-caution">${escapedHtml(godparentWindowTexts.caution)}</p>`
      : '';
  const items = baptisms.map((baptism) => baptismHtml(baptism, name)).join('');
  return `<h3 class="godparent-name">${escapedHtml(name)}</h3><p class="godparent-count">${godparentWindowTexts.count(baptisms.length)}</p>${caution}<ul class="godparent-baptisms">${items}</ul>`;
}

function baptismHtml(baptism: GodparentBaptism, shownName: string): string {
  const { childId, documents, moment, name, note, parents } = baptism;
  const written = name === shownName && note.length === 0 ? [] : `${name}. ${note}`.trim();
  const lines = [moment, parents, written]
    .flat()
    .flatMap((line) =>
      line.length === 0 ? [] : `<p class="godparent-line">${escapedHtml(line)}</p>`,
    );
  const cards =
    documents.length === 0
      ? `<p class="godparent-line">${isGuest() ? godparentWindowTexts.documentClosed : godparentWindowTexts.documentMissing}</p>`
      : documents.map((document) => documentCardHtml(document)).join('');
  const label = byGender(childId ?? '', godparentWindowTexts.godchild);
  return `<li class="godparent-baptism"><div class="godparent-child"><div class="godparent-label">${label}</div>${childHtml(baptism)}</div>${lines.join('')}${cards}</li>`;
}

function childHtml({ childId, childName }: GodparentBaptism): string {
  const name = escapedHtml(childName);
  return childId == null
    ? `<b class="godparent-outsider">${name}</b>`
    : `<button class="chip godparent-link" data-person="${childId}" type="button">${name}</button>`;
}
