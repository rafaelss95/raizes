import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { AnswerChoice } from '#source/client/recollections/answer-choices';
import type { ReplyOutcome } from '#source/client/recollections/recollection-flow';
import type { Recollection } from '#source/client/recollections/recollections';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  Button,
  ButtonKind,
  ButtonLook,
  ButtonRow,
  ButtonSize,
} from '#source/client/design-system/button';
import { ChoiceGrid } from '#source/client/design-system/choice-grid';
import { Form, FormStatus, StatusTone } from '#source/client/design-system/form';
import { FormSize } from '#source/client/design-system/form-size';
import { Space, Stack } from '#source/client/design-system/layout';
import {
  Heading,
  HeadingLevel,
  Leading,
  TextFace,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';
import { AnswerFields } from '#source/client/features/recollections/answer-fields';
import { RecollectionFaces } from '#source/client/features/recollections/recollection-faces';
import { submittedForm } from '#source/client/forms/written-form';
import { answerChoices } from '#source/client/recollections/answer-choices';
import { readAnswer } from '#source/client/recollections/read-answer';
import { sendAnswer, sendUnknown } from '#source/client/recollections/recollection-flow';
import { questionFor } from '#source/client/recollections/recollection-words';
import { recollectionTexts } from '#source/client/texts/recollection-texts';

const quietStatus = { text: '', tone: StatusTone.QUIET };

export function QuestionView(props: QuestionViewProps): ReactNode {
  const { onOutcome, onPostpone, question, viewerId } = props;
  const [status, setStatus] = useState(quietStatus);
  const choices = useMemo(() => answerChoices(question), [question]);
  const fail = (text: string): void => setStatus({ text, tone: StatusTone.ERROR });
  const show = async (sent: ReturnType<typeof sendUnknown>): Promise<void> => {
    const reply = await sent;
    if (reply?.failure != null) {
      fail(reply.failure);
    } else if (reply != null) {
      onOutcome(reply.outcome);
    }
  };
  const answer = (answers: ReadonlyArray<string>): void => {
    setStatus({ text: recollectionTexts.sending, tone: StatusTone.QUIET });
    show(sendAnswer(answers)).catch(ignoreFailure);
  };
  return (
    <Form
      onSubmit={(form) => {
        const { answers, problem } = readAnswer(submittedForm(form), question.kind, new Date());
        if (problem == null) {
          answer(answers);
        } else {
          fail(problem);
        }
      }}
      size={FormSize.LARGE}
    >
      <Stack gap={Space.ROOMY}>
        <RecollectionFaces recollection={question} />
        <StoryTitle>{questionFor(viewerId, question)}</StoryTitle>
      </Stack>
      <Choices choices={choices} onChoose={(text) => answer([text])} />
      <AnswerFields hasChoices={choices.length > 0} kind={question.kind} />
      <FormStatus size={FormSize.LARGE} text={status.text} tone={status.tone} />
      <QuestionButtons
        onPostpone={onPostpone}
        onUnknown={() => {
          show(sendUnknown()).catch(ignoreFailure);
        }}
      />
    </Form>
  );
}

export function StoryTitle({ children }: StoryTitleProps): ReactNode {
  return (
    <Heading
      face={TextFace.STORY}
      leading={Leading.TIGHT}
      level={HeadingLevel.THREE}
      size={TextSize.SIZE_23}
      weight={TextWeight.SEMIBOLD}
    >
      {children}
    </Heading>
  );
}

function Choices({ choices, onChoose }: ChoicesProps): ReactNode {
  return choices.length === 0 ? null : (
    <ChoiceGrid>
      {choices.map(({ label, text }) => (
        <Button key={text} onPress={() => onChoose(text)} size={ButtonSize.LARGE}>
          {label}
        </Button>
      ))}
    </ChoiceGrid>
  );
}

function QuestionButtons({ onPostpone, onUnknown }: QuestionButtonsProps): ReactNode {
  return (
    <>
      <ButtonRow>
        <Button onPress={onUnknown} size={ButtonSize.LARGE}>
          {recollectionTexts.unknown}
        </Button>
        <Button onPress={onPostpone} size={ButtonSize.LARGE}>
          {recollectionTexts.later}
        </Button>
      </ButtonRow>
      <Button kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY} size={ButtonSize.LARGE}>
        {recollectionTexts.send}
      </Button>
    </>
  );
}

type ChoicesProps = { choices: ReadonlyArray<AnswerChoice>; onChoose: (text: string) => void };

type QuestionButtonsProps = { onPostpone: () => void; onUnknown: () => void };

type QuestionViewProps = {
  onOutcome: (outcome: ReplyOutcome) => void;
  onPostpone: () => void;
  question: Recollection;
  viewerId: string;
};

type StoryTitleProps = { children: string };
