import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { Fact } from '#source/client/scenes/timeline/timeline-facts';
import type { TimelineYear as Year } from '#source/client/scenes/timeline/timeline-years';
import { isGuestPage } from '#source/client/app/guest-page';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { showPerson } from '#source/client/context-menu/show-person';
import { Button, ButtonLook } from '#source/client/design-system/button';
import {
  FactLook,
  FactName,
  FactPeople,
  FactSource,
  TimelineEnd,
  TimelineFact,
  TimelineYear,
  TimelineYears,
} from '#source/client/design-system/timeline/timeline-rows';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { NOW_GAP_IN_PIXELS } from '#source/client/scenes/timeline/timeline-measures';
import { shownFact } from '#source/client/scenes/timeline/timeline-years';
import { timelineCopy, withoutYearText, yearsLaterText } from '#source/client/texts/timeline-texts';

export function timelineSections(
  years: ReadonlyArray<Year>,
  undatedCount: number,
  onGrow: (count: number) => void,
): ReadonlyArray<GrowingSection> {
  const yearRows = years.map((year) => (): ReactNode => yearRow(year));
  return [
    {
      frame: (rows) => (
        <TimelineYears count={rows.length} onGrow={onGrow}>
          {rows}
        </TimelineYears>
      ),
      key: 'years',
      rows: [...yearRows, (): ReactNode => nowRow(undatedCount)],
    },
  ];
}

function yearRow({ facts, gap, passedCount, year }: Year): ReactNode {
  return (
    <TimelineYear
      gap={gap}
      key={year}
      label={String(year)}
      passed={passedCount == null ? null : yearsLaterText(passedCount)}
    >
      {facts.map((fact, index) => (
        <FactRow
          before={facts[index - 1] ?? null}
          fact={fact}
          key={`${fact.kind} ${fact.people.join(' ')}`}
        />
      ))}
    </TimelineYear>
  );
}

function nowRow(undatedCount: number): ReactNode {
  return (
    <TimelineEnd
      action={isGuestPage() ? null : <TellButton />}
      gap={NOW_GAP_IN_PIXELS}
      key="now"
      label={timelineCopy.today}
    >
      {withoutYearText(undatedCount)}
    </TimelineEnd>
  );
}

function FactRow({ before, fact }: FactRowProps): ReactNode {
  const shown = shownFact(fact, before);
  const { details, documentId, isOfViewer, isSameDay, names, people, personId, verb } = shown;
  return (
    <TimelineFact
      details={details}
      look={isOfViewer ? FactLook.HIGHLIGHTED : FactLook.PLAIN}
      menuTarget={personId}
      note={isSameDay ? timelineCopy.sameDay : null}
      onPress={() => {
        leaveTimeline();
        showPerson(personId);
      }}
      people={people.length > 1 ? FactPeople.COUPLE : FactPeople.ONE}
      portraits={people.map((id) => (
        <FamilyMonogram key={id} personId={id} />
      ))}
      source={documentId == null ? null : <OriginalBook documentId={documentId} />}
    >
      {names.map((name, index) => (
        <Fragment key={people[index]}>
          {index === 0 ? '' : timelineCopy.and}
          <FactName>{name}</FactName>
        </Fragment>
      ))}{' '}
      {verb}
    </TimelineFact>
  );
}

function OriginalBook({ documentId }: OriginalBookProps): ReactNode {
  return (
    <FactSource onPress={() => pageAction('openDocument')(documentId)}>
      {timelineCopy.originalBook}
    </FactSource>
  );
}

function TellButton(): ReactNode {
  return (
    <Button
      look={ButtonLook.PRIMARY}
      onPress={() => {
        leaveTimeline();
        pageAction('openSuggestion')(null);
      }}
      part="timeline-tell"
    >
      {timelineCopy.suggest}
    </Button>
  );
}

function leaveTimeline(): void {
  closeWindow(WindowName.TIMELINE);
  closeWindow(WindowName.DATES);
}

type FactRowProps = { before: Fact | null; fact: Fact };

type OriginalBookProps = { documentId: string };
