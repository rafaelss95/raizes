import type { ReactNode } from 'react';
import type { Journal } from '#source/client/journal/journal-client';
import type { JournalDay } from '#source/client/journal/journal-days';
import { DotLine, DotLook } from '#source/client/design-system/dot-line';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { Fold } from '#source/client/design-system/fold';
import { OutsideLink } from '#source/client/design-system/outside-link';
import { Section, SectionLook } from '#source/client/design-system/section';
import { JournalRows } from '#source/client/features/common/journal-rows';
import { journalDays } from '#source/client/journal/journal-days';
import { placesHint, searchRow } from '#source/client/journal/search-row';
import {
  agentRequestsText,
  dayText,
  emptyPlacesText,
  journalTexts,
  sentText,
} from '#source/client/texts/journal-texts';

export function JournalDiary({ journal, now, onOpenInquiry }: JournalDiaryProps): ReactNode {
  const days = journalDays(journal.inquiries, journal.searches, now);
  return days.length === 0 ? (
    <EmptyState
      hint={journalTexts.emptyJournalHint}
      picture={EmptyPicture.LEAF}
      title={journalTexts.emptyJournal}
    />
  ) : (
    days.map((day) => <Day day={day} key={day.day.getTime()} onOpenInquiry={onOpenInquiry} />)
  );
}

function Day({ day, onOpenInquiry }: DayProps): ReactNode {
  const { asked, emptySearches, notes, sent } = day;
  return (
    <Section look={SectionLook.PINNED} title={dayText(day.day, day.dayCount)}>
      {notes.length === 0 ? null : <Notes notes={notes} />}
      {emptySearches.length === 0 ? null : (
        <Fold hint={placesHint(emptySearches)} title={emptyPlacesText(emptySearches.length)}>
          <JournalRows
            onOpenInquiry={onOpenInquiry}
            rows={emptySearches.map((search) => searchRow(search))}
          />
        </Fold>
      )}
      {sent.length === 0 ? null : (
        <Fold title={sentText(sent.length)}>
          <JournalRows
            onOpenInquiry={onOpenInquiry}
            rows={sent.map(({ inquiry, step }) => ({
              chip: null,
              details: [],
              inquiryId: inquiry.id,
              text: step.text ?? '',
              title: inquiry.institution,
            }))}
          />
        </Fold>
      )}
      {asked.length === 0 ? null : (
        <Fold title={agentRequestsText(asked.length)}>
          <JournalRows
            onOpenInquiry={onOpenInquiry}
            rows={asked.map((search) => searchRow(search))}
          />
        </Fold>
      )}
    </Section>
  );
}

function Notes({ notes }: NotesProps): ReactNode {
  return (
    <DotLine.Root>
      {notes.map(({ address, isFound, text, title }, index) => (
        <DotLine.Item
          key={`${String(index)} ${title}`}
          look={isFound ? DotLook.FILLED : DotLook.HOLLOW}
          text={text}
          title={title}
        >
          {address.length === 0 ? null : (
            <OutsideLink address={address}>{journalTexts.seeSource}</OutsideLink>
          )}
        </DotLine.Item>
      ))}
    </DotLine.Root>
  );
}

type DayProps = { day: JournalDay; onOpenInquiry: (id: string) => void };

type JournalDiaryProps = { journal: Journal; now: Date; onOpenInquiry: (id: string) => void };

type NotesProps = Pick<JournalDay, 'notes'>;
