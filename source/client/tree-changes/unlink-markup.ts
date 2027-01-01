import type { Family, Person } from '#source/client/family/family-types';
import type { RemovableRelative } from '#source/client/tree-changes/link-removal';
import { escapedHtml } from '#source/client/page/dom';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { selectHtml } from '#source/client/tree-changes/edit-fields';
import { RelativeKind, removalOutcome } from '#source/client/tree-changes/link-removal';

const ID_SEPARATOR = ',';
const PARENT_COUNT = 2;
const REASON_LENGTH = 300;
const kindTexts = {
  [RelativeKind.FATHER]: unlinkTexts.father,
  [RelativeKind.MOTHER]: unlinkTexts.mother,
  [RelativeKind.SIBLING]: unlinkTexts.sibling,
} satisfies Record<RelativeKind, string>;

export function chosenIds(value: string): ReadonlyArray<string> {
  return value.split(ID_SEPARATOR).filter((id) => id.length > 0);
}

export function linkChoices(
  relatives: ReadonlyArray<RemovableRelative>,
  { people }: Family,
): ReadonlyArray<LinkChoice> {
  const names = new Map(people.map(({ id, name }) => [id, name]));
  const parentIds = relatives.flatMap(({ id, kind }) => (isParent(kind) ? [id] : []));
  const single = relatives.map(({ id, kind }): LinkChoice => [
    id,
    `${kindTexts[kind]}: ${names.get(id) ?? ''}`,
  ]);
  return parentIds.length < PARENT_COUNT
    ? single
    : [[parentIds.join(ID_SEPARATOR), unlinkTexts.bothParents], ...single];
}

export function outcomeHtml(
  family: Family,
  personId: string,
  relativeIds: ReadonlyArray<string>,
): string {
  const { documentCount, leaving, staying } = removalOutcome(family, { personId, relativeIds });
  const names = leaving.map(({ name }) => `<li>${escapedHtml(name)}</li>`).join('');
  const list =
    leaving.length === 0
      ? `<p><b>${unlinkTexts.nobodyLeaves}</b></p>`
      : `<p><b>${unlinkTexts.leave(leaving.length)}</b></p><ul class="leaving-people">${names}</ul>`;
  const others = [
    staying.length === 0 ? '' : unlinkTexts.stay(staying.map(({ name }) => name)),
    documentCount === 0 ? '' : unlinkTexts.documentsLeave(documentCount),
  ].map((text) => (text.length === 0 ? '' : `<p>${escapedHtml(text)}</p>`));
  return `${list}${others.join('')}`;
}

export function unlinkBodyHtml(person: Person, choices: ReadonlyArray<LinkChoice>): string {
  const [first = ['', '']] = choices;
  const [chosen, onlyText] = first;
  const choice =
    choices.length === 1
      ? `<input data-element="unlink-choice" type="hidden" value="${escapedHtml(chosen)}" /><p>${escapedHtml(onlyText)}</p>`
      : selectHtml({ chosen, label: unlinkTexts.which, name: 'unlink-choice', options: choices });
  return `<form class="edit-form" data-element="unlink-form" data-form="unlink" id="unlink-form" novalidate><p class="unlink-name">${escapedHtml(person.name)}</p>${choice}<div aria-live="polite" class="unlink-outcome" data-element="unlink-outcome"></div><label class="field-label">${unlinkTexts.reason}<textarea class="ui-textarea" data-element="unlink-reason" maxlength="${String(REASON_LENGTH)}" placeholder="${unlinkTexts.reasonExample}"></textarea></label><p class="hint">${unlinkTexts.kept}</p></form>`;
}

export function unlinkFootHtml(): string {
  return `<div class="sheet-foot"><p aria-live="polite" class="hint" data-element="unlink-status"></p><button class="button" data-cancel type="button">${unlinkTexts.cancel}</button><button class="button primary" form="unlink-form" type="submit">${unlinkTexts.remove}</button></div>`;
}

function isParent(kind: RelativeKind): boolean {
  switch (kind) {
    case RelativeKind.FATHER:
    case RelativeKind.MOTHER:
      return true;
    case RelativeKind.SIBLING:
      return false;
  }
}

export type LinkChoice = readonly [string, string];
