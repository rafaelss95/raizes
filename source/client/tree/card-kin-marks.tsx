import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { FiliationMark, RepeatedBadge } from '#source/client/design-system/tree/card-parts';
import { meetingLineCount } from '#source/client/family/ancestor-numbers';
import { filiationState } from '#source/client/family/filiation';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';

export function CardKinMarks({ person }: CardKinMarksProps): ReactNode {
  const count = meetingLineCount(viewState.rootId, person.id);
  const state = filiationState(person);
  return (
    <>
      {count === 0 ? null : <RepeatedBadge>{ancestorNumberTexts.badge(count)}</RepeatedBadge>}
      {state == null ? null : <FiliationMark state={state} />}
    </>
  );
}

export function spokenKinMarks(person: Person): ReadonlyArray<string> {
  const count = meetingLineCount(viewState.rootId, person.id);
  const state = filiationState(person);
  return [
    count === 0 ? [] : ancestorNumberTexts.spokenLines(count),
    state == null ? [] : filiationTexts.spoken[state],
  ].flat();
}

type CardKinMarksProps = { person: Person };
