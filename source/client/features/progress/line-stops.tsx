import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { LineStop } from '#source/client/family/ancestor-proof';
import type { DistantStops } from '#source/client/progress/progress-facts';
import { pageAction } from '#source/client/app/page-actions';
import { GrowingList } from '#source/client/design-system/growing-list';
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
  const sections = useMemo(
    () => stopsByDistance(stops).map((group) => sectionOf(group, onLeave)),
    [onLeave, stops],
  );
  return <GrowingList sections={sections} />;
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

function sectionOf({ distance, stops }: DistantStops, onLeave: () => void): GrowingSection {
  return {
    frame: (rows): ReactNode => (
      <PinnedSection count={String(stops.length)} title={progressTexts.stopsAt(distance)}>
        <LetterRows.Root>{rows}</LetterRows.Root>
      </PinnedSection>
    ),
    key: String(distance),
    rows: stops.map((stop) => (): ReactNode => stopRow(stop, onLeave)),
  };
}

function stopRow(stop: LineStop, onLeave: () => void): ReactNode {
  return <StopRow key={stop.personId} onLeave={onLeave} stop={stop} />;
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
