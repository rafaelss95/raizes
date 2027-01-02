import type { ReactNode } from 'react';
import type { LineStop } from '#source/client/family/ancestor-proof';
import { pageAction } from '#source/client/app/page-actions';
import { LetterRows, RingLine, RowSide } from '#source/client/design-system/letter-rows';
import { PinnedSection } from '#source/client/design-system/section-heading';
import { personOf } from '#source/client/family/family-store';
import { FamilySide } from '#source/client/family/family-types';
import { initials } from '#source/client/family/names';
import {
  stopDetails,
  stopPlace,
  stopsByDistance,
  stopTarget,
  StopTarget,
} from '#source/client/progress/progress-facts';
import { progressTexts } from '#source/client/texts/progress-texts';

const rowSides = {
  [FamilySide.FATHER]: RowSide.FIRST,
  [FamilySide.MOTHER]: RowSide.SECOND,
} satisfies Record<FamilySide, RowSide>;

export function LineStops({ onLeave, stops }: LineStopsProps): ReactNode {
  return stopsByDistance(stops).map(({ distance, stops: listed }) => (
    <PinnedSection
      count={String(listed.length)}
      key={distance}
      title={progressTexts.stopsAt(distance)}
    >
      <LetterRows.Root>
        {listed.map((stop) => (
          <StopRow key={stop.personId} onLeave={onLeave} stop={stop} />
        ))}
      </LetterRows.Root>
    </PinnedSection>
  ));
}

function StopRow({ onLeave, stop }: StopRowProps): ReactNode {
  const { personId, side, unprovenIds } = stop;
  const { name } = personOf(personId);
  return (
    <LetterRows.Row
      detail={stopPlace(stop)}
      letters={initials(name)}
      line={unprovenIds.length === 0 ? RingLine.SOLID : RingLine.DASHED}
      notes={stopDetails(stop)}
      onPress={() => openStop(stop, onLeave)}
      side={side == null ? RowSide.NONE : rowSides[side]}
      title={name}
    />
  );
}

function openStop(stop: LineStop, onLeave: () => void): void {
  switch (stopTarget(stop)) {
    case StopTarget.PERSON:
      onLeave();
      pageAction('openPerson')(stop.personId);
      break;
    case StopTarget.QUESTIONS:
      pageAction('openQuestions')(stop.personId);
      break;
  }
}

type LineStopsProps = { onLeave: () => void; stops: ReadonlyArray<LineStop> };

type StopRowProps = { onLeave: () => void; stop: LineStop };
