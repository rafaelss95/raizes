import type { ReactNode, RefObject } from 'react';
import { useCallback } from 'react';
import type { Review } from '#source/client/proposals/proposal-flow';
import type { ProposalDoubt } from '#source/client/proposals/read-proposal';
import { Button, ButtonKind, ButtonLook, ButtonRow } from '#source/client/design-system/button';
import { Hint, RowForm } from '#source/client/design-system/form';
import {
  ReviewDoubt,
  ReviewDoubts,
  ReviewPart,
  ReviewPartLook,
} from '#source/client/design-system/review-parts';
import { TextField } from '#source/client/design-system/text-field';
import { Paragraph, TextWeight } from '#source/client/design-system/typography';
import { submittedForm, textIn } from '#source/client/forms/written-form';
import {
  lookAt,
  SendState,
  startWriting,
  writeAnswer,
} from '#source/client/proposals/proposal-flow';
import { doubtCountText, proposalTexts } from '#source/client/texts/proposal-texts';

export const ANSWER_FIELD = 'answer';

export function DoubtsPart({ answerForm, review }: DoubtsPartProps): ReactNode {
  const { answers, proposal, state, writingId } = review;
  const { doubts } = proposal;
  return (
    <ReviewPart look={ReviewPartLook.ASKING} part="doubts" title={doubtCountText(doubts.length)}>
      <ReviewDoubts>
        {doubts.map((doubt) => (
          <ReviewDoubt key={doubt.id}>
            <Paragraph>{doubt.question}</Paragraph>
            {writingId === doubt.id ? (
              <AnswerForm
                answer={answers.get(doubt.id) ?? ''}
                answerForm={answerForm}
                id={doubt.id}
              />
            ) : (
              <KnownAnswer
                answer={answers.get(doubt.id) ?? null}
                doubt={doubt}
                isLocked={state !== SendState.IDLE}
              />
            )}
          </ReviewDoubt>
        ))}
      </ReviewDoubts>
      {doubts.every(({ id }) => answers.has(id)) ? null : <Hint>{proposalTexts.unreadHint}</Hint>}
    </ReviewPart>
  );
}

function AnswerForm({ answer, answerForm, id }: AnswerFormProps): ReactNode {
  const reference = useCallback(
    (form: HTMLFormElement | null) => {
      Object.assign(answerForm, { current: form });
      const field = form?.elements.namedItem(ANSWER_FIELD);
      if (field instanceof HTMLElement) {
        field.focus();
      }
    },
    [answerForm],
  );
  return (
    <RowForm
      onSubmit={(form) => writeAnswer(id, textIn(submittedForm(form), ANSWER_FIELD))}
      reference={reference}
    >
      <TextField
        label={proposalTexts.answerLabel}
        maximumLength={120}
        name={ANSWER_FIELD}
        start={answer}
      />
      <Button onPress={() => writeAnswer(id, '')}>{proposalTexts.clearAnswer}</Button>
      <Button kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY}>
        {proposalTexts.keepAnswer}
      </Button>
    </RowForm>
  );
}

function KnownAnswer({ answer, doubt, isLocked }: KnownAnswerProps): ReactNode {
  return (
    <>
      {answer == null ? null : <Paragraph weight={TextWeight.BOLD}>{answer}</Paragraph>}
      <ButtonRow>
        <Button onPress={() => lookAt(doubt.range)}>{proposalTexts.seeInPicture}</Button>
        <Button isDisabled={isLocked} onPress={() => startWriting(doubt.id)}>
          {proposalTexts.write}
        </Button>
      </ButtonRow>
    </>
  );
}

type AnswerFormProps = {
  answer: string;
  answerForm: RefObject<HTMLFormElement | null>;
  id: string;
};

type DoubtsPartProps = { answerForm: RefObject<HTMLFormElement | null>; review: Review };

type KnownAnswerProps = { answer: string | null; doubt: ProposalDoubt; isLocked: boolean };
