import type { ReactNode, Ref } from 'react';
import type { Find } from '#source/client/questions/finds-client';
import type { Question } from '#source/client/questions/questions';
import type { QuestionsState } from '#source/client/questions/questions-flow';
import { MessageEvents } from '#source/client/design-system/message-events';
import { Section, SectionLook } from '#source/client/design-system/section';
import { MarkRow, PromptText, StepDots } from '#source/client/design-system/sheet-parts';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { RetryMessage } from '#source/client/features/common/answer-area';
import { FileLink } from '#source/client/features/common/sent-file';
import { agentPrompt } from '#source/client/questions/agent-prompt';
import { retryQuestions } from '#source/client/questions/questions-flow';
import { waitingFinds } from '#source/client/questions/waiting-finds';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { questionsTexts } from '#source/client/texts/questions-texts';

export function PrivatePart({ promptAt, question, state }: PrivatePartProps): ReactNode {
  const { failure, finds } = state;
  return (
    <>
      {failure == null ? null : <RetryMessage onRetry={retryQuestions} text={failure} />}
      <MarkRow>
        <AdminBadge />
      </MarkRow>
      <SentFinds finds={waitingFinds(question.id, finds)} />
      <Section look={SectionLook.PLAIN} title={questionsTexts.agentTitle}>
        <PromptText reference={promptAt}>{agentPrompt(question)}</PromptText>
      </Section>
    </>
  );
}

function SentFinds({ finds }: SentFindsProps): ReactNode {
  return finds.length === 0 ? null : (
    <Section look={SectionLook.PLAIN} title={questionsTexts.sentTitle}>
      <StepDots.Root>
        <StepDots.Item isDone label={questionsTexts.saved} />
        <StepDots.Item
          detail={questionsTexts.inTreeDetail}
          isDone={false}
          label={questionsTexts.inTree}
        />
      </StepDots.Root>
      <MessageEvents.Root>
        {finds.map(({ createdAt, files, message }, index) => (
          <MessageEvents.Item
            date={createdAt}
            key={`${String(index)} ${createdAt}`}
            moment={fullMomentText(createdAt) ?? ''}
            text={message}
          >
            {files.map((file) => (
              <FileLink file={file} key={file.id} />
            ))}
          </MessageEvents.Item>
        ))}
      </MessageEvents.Root>
    </Section>
  );
}

type PrivatePartProps = {
  promptAt: Ref<HTMLParagraphElement>;
  question: Question;
  state: QuestionsState;
};

type SentFindsProps = { finds: ReadonlyArray<Find> };
