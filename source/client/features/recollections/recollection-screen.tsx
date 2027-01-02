import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { ReplyOutcome } from '#source/client/recollections/recollection-flow';
import type { Recollection } from '#source/client/recollections/recollections';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { useAnswer } from '#source/client/app/use-answer';
import { useStore } from '#source/client/app/use-store';
import { Button, ButtonLook, ButtonRow, ButtonSize } from '#source/client/design-system/button';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { Outcome } from '#source/client/design-system/outcome';
import { QuoteBox } from '#source/client/design-system/quote-box';
import { AnswerArea } from '#source/client/features/common/answer-area';
import { PageWindow } from '#source/client/features/common/page-window';
import { LargeHint } from '#source/client/features/recollections/answer-fields';
import { QuestionView, StoryTitle } from '#source/client/features/recollections/question-view';
import {
  answererId,
  hideCard,
  loadQuestion,
  postpone,
  recollectionStore,
} from '#source/client/recollections/recollection-flow';
import { recollectionTexts } from '#source/client/texts/recollection-texts';

const OUTCOME_VIEW = 'outcome';

export function RecollectionScreen({ onClose }: ScreenProps): ReactNode {
  useEffect(hideCard, []);
  const { question } = useStore(recollectionStore);
  const [outcome, setOutcome] = useState<ReplyOutcome | null>(null);
  const { answer, askAgain } = useAnswer(loadQuestion);
  const view = outcome == null ? question?.id : OUTCOME_VIEW;
  return (
    <PageWindow isLive listKey={view} title={recollectionTexts.title}>
      <AnswerArea
        answer={answer}
        failure={answer?.failure}
        onRetry={askAgain}
        waitingText={recollectionTexts.loading}
      >
        {() => (
          <RecollectionView
            onClose={onClose}
            onOutcome={setOutcome}
            outcome={outcome}
            question={question}
          />
        )}
      </AnswerArea>
    </PageWindow>
  );
}

function OutcomeView({ onAnother, onClose, outcome }: OutcomeViewProps): ReactNode {
  const { answer, hasAnother, hint, title } = outcome;
  return (
    <Outcome>
      <StoryTitle>{title}</StoryTitle>
      {answer == null ? null : <QuoteBox title={recollectionTexts.yourAnswer}>{answer}</QuoteBox>}
      <LargeHint>{hint}</LargeHint>
      {hasAnother ? null : <LargeHint>{recollectionTexts.thanksForToday}</LargeHint>}
      <ButtonRow>
        <Button onPress={onClose} size={ButtonSize.LARGE}>
          {recollectionTexts.close}
        </Button>
        {hasAnother ? (
          <Button look={ButtonLook.PRIMARY} onPress={onAnother} size={ButtonSize.LARGE}>
            {recollectionTexts.another}
          </Button>
        ) : null}
      </ButtonRow>
    </Outcome>
  );
}

function RecollectionView(props: RecollectionViewProps): ReactNode {
  const { onClose, onOutcome, outcome, question } = props;
  const viewerId = answererId();
  if (outcome != null) {
    return <OutcomeView onAnother={() => onOutcome(null)} onClose={onClose} outcome={outcome} />;
  }
  return question == null || viewerId == null ? (
    <EmptyState
      hint={recollectionTexts.emptyHint}
      picture={EmptyPicture.CHECK}
      title={recollectionTexts.emptyTitle}
    />
  ) : (
    <QuestionView
      key={question.id}
      onOutcome={onOutcome}
      onPostpone={() => {
        onClose();
        postpone();
      }}
      question={question}
      viewerId={viewerId}
    />
  );
}

type OutcomeViewProps = { onAnother: () => void; onClose: () => void; outcome: ReplyOutcome };

type RecollectionViewProps = {
  onClose: () => void;
  onOutcome: (outcome: ReplyOutcome | null) => void;
  outcome: ReplyOutcome | null;
  question: Recollection | null;
};
