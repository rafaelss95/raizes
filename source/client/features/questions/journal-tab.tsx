import type { ReactNode } from 'react';
import type { Journal } from '#source/client/journal/journal-client';
import type { QuestionsState } from '#source/client/questions/questions-flow';
import { WaitingArea } from '#source/client/design-system/loading';
import { RingRows } from '#source/client/design-system/ring-rows';
import { Section, SectionLook } from '#source/client/design-system/section';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { InquiryList } from '#source/client/features/common/inquiry-list';
import { JournalDiary } from '#source/client/features/common/journal-diary';
import { QuestionRow } from '#source/client/features/questions/question-row';
import { RetryMessage } from '#source/client/features/questions/retry-message';
import { openFrom } from '#source/client/questions/questions-flow';
import { waitingQuestions } from '#source/client/questions/waiting-finds';
import { journalTexts } from '#source/client/texts/journal-texts';
import { questionsTexts } from '#source/client/texts/questions-texts';

export function DiaryTab({ state: { journal, openedAt } }: JournalTabProps): ReactNode {
  if (journal == null) {
    return <WaitingArea text={journalTexts.loading} />;
  }
  return journal.failure == null ? (
    <JournalDiary journal={journal} now={openedAt} onOpenInquiry={openFrom} />
  ) : (
    <RetryMessage text={journal.failure} />
  );
}

export function InquiriesTab({ state }: JournalTabProps): ReactNode {
  const { failure, journal } = state;
  if (journal == null) {
    return <WaitingArea text={journalTexts.loading} />;
  }
  const refusal = journal.failure ?? failure;
  return refusal == null ? (
    <Inquiries journal={journal} state={state} />
  ) : (
    <RetryMessage text={refusal} />
  );
}

function Inquiries({ journal, state: { finds, openedAt } }: InquiriesProps): ReactNode {
  const waiting = waitingQuestions(finds);
  return (
    <>
      {waiting.length === 0 ? null : (
        <Section
          count={waiting.length}
          look={SectionLook.PINNED}
          mark={<AdminBadge />}
          title={questionsTexts.waitingCheck}
        >
          <RingRows.Root>
            {waiting.map((question) => (
              <QuestionRow key={question.id} question={question} />
            ))}
          </RingRows.Root>
        </Section>
      )}
      <InquiryList inquiries={journal.inquiries} now={openedAt} onOpenInquiry={openFrom} />
    </>
  );
}

type InquiriesProps = { journal: Journal; state: QuestionsState };

type JournalTabProps = { state: QuestionsState };
