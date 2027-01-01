import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { meetingLineCount } from '#source/client/family/ancestor-numbers';
import { filiationState } from '#source/client/family/filiation';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';

export function cardKinMarksHtml(person: Person): string {
  const count = meetingLineCount(viewState.rootId, person.id);
  const state = filiationState(person);
  return [
    count === 0
      ? ''
      : `<span aria-hidden="true" class="repeated-badge" data-part="repeated-badge">${ancestorNumberTexts.badge(count)}</span>`,
    state == null
      ? ''
      : `<span aria-hidden="true" class="filiation-mark filiation-mark-on-line" data-filiation="${state}" data-part="filiation-mark"></span>`,
  ].join('');
}

export function spokenKinMarks(person: Person): ReadonlyArray<string> {
  const count = meetingLineCount(viewState.rootId, person.id);
  const state = filiationState(person);
  return [
    count === 0 ? [] : ancestorNumberTexts.spokenLines(count),
    state == null ? [] : filiationTexts.spoken[state],
  ].flat();
}
