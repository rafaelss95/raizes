import type { ReactNode } from 'react';
import type { Journal } from '#source/client/journal/journal-client';
import type { JournalRow } from '#source/client/journal/journal-row';
import { Section, SectionLook } from '#source/client/design-system/section';
import { JournalRows } from '#source/client/features/common/journal-rows';
import { attemptsOf } from '#source/client/journal/attempts';
import { journalTexts } from '#source/client/texts/journal-texts';

export function Attempts(props: AttemptsProps): ReactNode {
  const { journal, now, onOpenInquiry, personIds } = props;
  const { expected, searched } = attemptsOf(journal, personIds, now);
  return (
    <>
      <AttemptSection
        onOpenInquiry={onOpenInquiry}
        rows={expected}
        shownCount={2}
        title={journalTexts.expected}
      />
      <AttemptSection
        onOpenInquiry={onOpenInquiry}
        rows={searched}
        shownCount={4}
        title={journalTexts.searched}
      />
    </>
  );
}

function AttemptSection(props: AttemptSectionProps): ReactNode {
  const { onOpenInquiry, rows, shownCount, title } = props;
  return rows.length === 0 ? null : (
    <Section look={SectionLook.PLAIN} title={title}>
      <JournalRows onOpenInquiry={onOpenInquiry} rows={rows} shownCount={shownCount} />
    </Section>
  );
}

type AttemptSectionProps = {
  onOpenInquiry: (id: string) => void;
  rows: ReadonlyArray<JournalRow>;
  shownCount: number;
  title: string;
};

type AttemptsProps = {
  journal: Journal;
  now: Date;
  onOpenInquiry: (id: string) => void;
  personIds: ReadonlyArray<string>;
};
