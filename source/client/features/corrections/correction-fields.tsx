import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Corrected } from '#source/client/corrections/correction-flow';
import type { Sender } from '#source/client/features/common/sender-fields';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { changedPart } from '#source/client/corrections/changed-part';
import { Hint } from '#source/client/design-system/form';
import { TextAreaField, TextAreaHeight } from '#source/client/design-system/text-area-field';
import { ComparedText, TextComparison } from '#source/client/design-system/text-comparison';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { SenderChanger, SenderName, useSender } from '#source/client/features/common/sender-fields';
import {
  correctionTexts,
  lineRulesOf,
  suggestedByText,
} from '#source/client/texts/correction-texts';

export const NOTE_FIELD = 'note';
export const TEXT_FIELD = 'text';

export function CorrectionFields(props: CorrectionFieldsProps): ReactNode {
  const { corrected, formId, suggestion } = props;
  const { isDirect, part, title } = corrected;
  const rules = lineRulesOf(part);
  return (
    <>
      {suggestion == null ? null : (
        <Words tag={WordsTag.NAME}>{suggestedByText(suggestion.authorName)}</Words>
      )}
      <Hint>{title}</Hint>
      {suggestion == null ? (
        <TextField label={correctionTexts.written} start={corrected.current} />
      ) : (
        <SuggestedText current={corrected.current} suggested={suggestion.message} />
      )}
      {rules == null ? null : <Hint>{rules.hint}</Hint>}
      {isDirect ? null : <CorrectionSender formId={formId} />}
      {suggestion?.hasSender === true ? (
        <TextAreaField label={correctionTexts.note} maximumLength={1000} name={NOTE_FIELD} />
      ) : null}
    </>
  );
}

function CorrectionSender({ formId }: CorrectionSenderProps): ReactNode {
  const sender: Sender = useSender(formId);
  return (
    <>
      <SenderName formId={formId} sender={sender} />
      <SenderChanger sender={sender} />
    </>
  );
}

function SuggestedText({ current, suggested }: SuggestedTextProps): ReactNode {
  const [text, setText] = useState(suggested);
  const { changed, end, start } = changedPart(current, text);
  return (
    <TextComparison>
      <ComparedText changed={changed} end={end} start={start} title={correctionTexts.current} />
      <TextField label={correctionTexts.suggested} onWrite={setText} start={suggested} />
    </TextComparison>
  );
}

function TextField({ label, onWrite, start }: TextFieldProps): ReactNode {
  return (
    <TextAreaField
      height={TextAreaHeight.LONG}
      label={label}
      maximumLength={6000}
      name={TEXT_FIELD}
      onWrite={onWrite}
      start={start}
    />
  );
}

type CorrectionFieldsProps = {
  corrected: Corrected;
  formId: string;
  suggestion: FamilySuggestion | null;
};

type CorrectionSenderProps = { formId: string };

type SuggestedTextProps = { current: string; suggested: string };

type TextFieldProps = {
  label: string;
  onWrite?: ((text: string) => void) | undefined;
  start: string;
};
