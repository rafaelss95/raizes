import type { ReactNode } from 'react';
import type { Journal } from '#source/client/journal/journal-client';
import type { QuestionsState } from '#source/client/questions/questions-flow';
import { RingRows } from '#source/client/design-system/ring-rows';
import { Section, SectionLook } from '#source/client/design-system/section';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { AnswerArea } from '#source/client/features/common/answer-area';
import { InquiryList } from '#source/client/features/common/inquiry-list';
import { JournalDiary } from '#source/client/features/common/journal-diary';
import { QuestionRow } from '#source/client/features/questions/question-row';
import { openFrom, retryQuestions } from '#source/client/questions/questions-flow';
import { waitingQuestions } from '#source/client/questions/waiting-finds';
import { journalTexts } from '#source/client/texts/journal-texts';
import { questionsTexts } from '#source/client/texts/questions-texts';

export function DiaryTab({ state: { journal, openedAt } }: JournalTabProps): ReactNode {
  return (
    <AnswerArea
      answer={journal}
      failure={journal?.failure}
      onRetry={retryQuestions}
      waitingText={journalTexts.loading}
    >
      {(loaded) => <JournalDiary journal={loaded} now={openedAt} onOpenInquiry={openFrom} />}
    </AnswerArea>
  );
}

export function InquiriesTab({ state }: JournalTabProps): ReactNode {
  const { failure, journal } = state;
  return (
    <AnswerArea
      answer={journal}
      failure={journal == null ? null : (journal.failure ?? failure)}
      onRetry={retryQuestions}
      waitingText={journalTexts.loading}
    >
      {(loaded) => <Inquiries journal={loaded} state={state} />}
    </AnswerArea>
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
