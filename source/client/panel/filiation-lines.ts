import type { Filiation } from '#source/client/family/document-record';
import type { Person, ToldFiliation } from '#source/client/family/family-types';
import { filiationState } from '#source/client/family/filiation';
import { groupedBy } from '#source/client/family/grouped';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { factSourceHtml } from '#source/client/panel/source-links';
import { filiationTexts } from '#source/client/texts/filiation-texts';
import { capitalized } from '#source/client/texts/joined-text';

export function filiationLines(person: Person): ReadonlyArray<string> {
  const { filiations = [], id } = person;
  const state = filiationState(person);
  if (state == null) {
    return [];
  }
  const told = [...groupedBy(filiations, (filiation) => filiation.told)].map(([word, papers]) =>
    toldHtml(id, word, papers),
  );
  const reason = `<div class="link-reason">${filiationTexts.reasons[state]}</div>`;
  return [detailLineHtml(filiationTexts.heading, `${told.join('')}${reason}`)];
}

function sourceOf({ documentId, paper }: ToldFiliation): string {
  const text = capitalized(paper);
  const link = documentId == null ? '' : factSourceHtml(documentId, text);
  return `<div class="origin">${link.length === 0 ? escapedHtml(text) : link}</div>`;
}

function toldHtml(id: string, told: Filiation, papers: ReadonlyArray<ToldFiliation>): string {
  const word = capitalized(byGender(id, filiationTexts.words[told]));
  const sources = papers.map((paper) => sourceOf(paper));
  return `<div><b class="link-level-name">${word}</b>${sources.join('')}</div>`;
}
