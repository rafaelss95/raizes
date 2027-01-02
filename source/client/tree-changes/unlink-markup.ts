import type { Family, Person } from '#source/client/family/family-types';
import type { LinkChoice } from '#source/client/tree-changes/link-choices';
import { escapedHtml } from '#source/client/page/dom';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { selectHtml } from '#source/client/tree-changes/edit-fields';
import { removalOutcome } from '#source/client/tree-changes/link-removal';

const REASON_LENGTH = 300;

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
