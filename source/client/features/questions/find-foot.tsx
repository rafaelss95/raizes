import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Question } from '#source/client/questions/questions';
import type { QuestionsState } from '#source/client/questions/questions-flow';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { FileChoice } from '#source/client/design-system/file-choice';
import { FootNote } from '#source/client/design-system/foot-note';
import { StatusTone } from '#source/client/design-system/form';
import { fileRefusal } from '#source/client/forms/attachment-rules';
import { submittedForm, textIn } from '#source/client/forms/written-form';
import { sendFound } from '#source/client/questions/questions-flow';
import { waitingFinds } from '#source/client/questions/waiting-finds';
import { questionsTexts } from '#source/client/texts/questions-texts';

const EXAMPLE_BOOK = 7;
const EXAMPLE_SHEET = 56;
const FILE_KINDS = 'image/*,application/pdf';
const NOTE_FIELD = 'note';
const startStatus = { text: questionsTexts.findHint, tone: StatusTone.QUIET };

export function FindFoot({ question, state }: FindFootProps): ReactNode {
  const [isWriting, setIsWriting] = useState(false);
  const hasFinds = waitingFinds(question.id, state.finds).length > 0;
  return isWriting ? (
    <FindForm onLeave={() => setIsWriting(false)} questionId={question.id} />
  ) : (
    <Button look={ButtonLook.PRIMARY} onPress={() => setIsWriting(true)}>
      {hasFinds ? questionsTexts.foundMore : questionsTexts.found}
    </Button>
  );
}

function ChosenFiles({ files, onChoose }: ChosenFilesProps): ReactNode {
  return (
    <FileChoice
      kinds={FILE_KINDS}
      onChoose={onChoose}
      text={files.length === 0 ? questionsTexts.attach : files.map(({ name }) => name).join(', ')}
    />
  );
}

function FindForm({ onLeave, questionId }: FindFormProps): ReactNode {
  const [files, setFiles] = useState<ReadonlyArray<File>>([]);
  const [status, setStatus] = useState(startStatus);
  const handleChoose = (chosen: ReadonlyArray<File>): void => {
    const [refusal] = chosen.flatMap((file, index) => fileRefusal(file, index) ?? []);
    setFiles(refusal == null ? chosen : []);
    setStatus(refusal == null ? startStatus : { text: refusal, tone: StatusTone.ERROR });
  };
  const send = async (element: HTMLFormElement): Promise<void> => {
    const message = textIn(submittedForm(element), NOTE_FIELD);
    if (files.length === 0 && message.length === 0) {
      setStatus({ text: questionsTexts.findMissing, tone: StatusTone.ERROR });
      return;
    }
    setStatus({ text: questionsTexts.sending, tone: StatusTone.QUIET });
    const { failure, isSent } = await sendFound(questionId, files, message);
    if (isSent) {
      onLeave();
    } else if (failure != null && element.isConnected) {
      setStatus({ text: failure, tone: StatusTone.ERROR });
    } else if (failure != null) {
      pageAction('showToast')(failure);
    }
  };
  return (
    <FootNote
      example={questionsTexts.noteExample(EXAMPLE_BOOK, EXAMPLE_SHEET)}
      hasFocus={false}
      label={questionsTexts.noteLabel}
      lead={<ChosenFiles files={files} onChoose={handleChoose} />}
      maximumLength={500}
      name={NOTE_FIELD}
      onSubmit={(element) => {
        send(element).catch(ignoreFailure);
      }}
      status={status.text}
      tone={status.tone}
    >
      <Button onPress={onLeave}>{questionsTexts.cancel}</Button>
      <Button kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY}>
        {questionsTexts.send}
      </Button>
    </FootNote>
  );
}

type ChosenFilesProps = {
  files: ReadonlyArray<File>;
  onChoose: (files: ReadonlyArray<File>) => void;
};

type FindFootProps = { question: Question; state: QuestionsState };

type FindFormProps = { onLeave: () => void; questionId: string };
