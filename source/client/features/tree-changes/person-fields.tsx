import type { ReactNode } from 'react';
import { useId } from 'react';
import type { Proof } from '#source/client/family/family-types';
import type { FactField } from '#source/client/tree-changes/change-types';
import type { WrittenFact } from '#source/client/tree-changes/written-facts';
import { FactFold } from '#source/client/design-system/fact-fold';
import { Hint } from '#source/client/design-system/form';
import { SuggestingField } from '#source/client/design-system/suggesting-field';
import { TextAreaField, TextAreaHeight } from '#source/client/design-system/text-area-field';
import { TextField } from '#source/client/design-system/text-field';
import { Sex } from '#source/client/family/family-types';
import { ChoiceField } from '#source/client/features/tree-changes/choice-field';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { factNames } from '#source/client/texts/tree-news-texts';
import { proofOptions, untoldOption } from '#source/client/tree-changes/edit-fields';
import { placesLike } from '#source/client/tree-changes/known-places';
import { exampleDates } from '#source/client/tree-changes/written-date';

const NOTE_SEPARATOR = '\n\n';
const SHORT_TEXT_LENGTH = 250;
const sexOptions = [
  untoldOption,
  { text: treeChangesTexts.sexes[Sex.FEMALE], value: Sex.FEMALE },
  { text: treeChangesTexts.sexes[Sex.MALE], value: Sex.MALE },
];

export function FactFields({ fact, field, isOpen }: FactFieldsProps): ReactNode {
  const name = `edit-${field}`;
  const shown = [fact.date, fact.place].filter((part) => part.length > 0).join(', ');
  return (
    <FactFold isOpen={isOpen} title={factNames[field]} value={shown || treeChangesTexts.emptyValue}>
      <ShortField
        example={treeChangesTexts.dateExample(exampleDates)}
        label={treeChangesTexts.date}
        name={`${name}-date`}
        start={fact.date}
      />
      <SuggestingField
        example={treeChangesTexts.placeExample}
        label={treeChangesTexts.place}
        maximumLength={SHORT_TEXT_LENGTH}
        name={`${name}-place`}
        start={fact.place}
        suggestionsFor={placesLike}
      />
      <ShortField
        example={treeChangesTexts.detailsExample}
        label={treeChangesTexts.details}
        name={`${name}-details`}
        start={fact.details}
      />
      <ShortField
        example={treeChangesTexts.sourceExample}
        label={treeChangesTexts.source}
        name={`${name}-source`}
        start={fact.source}
      />
      <ProofField chosen={fact.proof} label={treeChangesTexts.certainty} name={`${name}-proof`} />
    </FactFold>
  );
}

export function NameField({ name }: NameFieldProps): ReactNode {
  return (
    <TextField label={treeChangesTexts.name} maximumLength={160} name="edit-name" start={name} />
  );
}

export function NotesField({ notes }: NotesFieldProps): ReactNode {
  const hintId = useId();
  return (
    <>
      <TextAreaField
        height={TextAreaHeight.TALL}
        hintId={hintId}
        label={treeChangesTexts.notes}
        maximumLength={12_000}
        name="edit-notes"
        start={notes.join(NOTE_SEPARATOR)}
      />
      <Hint id={hintId}>{treeChangesTexts.notesHint}</Hint>
    </>
  );
}

export function ProofField(props: ProofFieldProps): ReactNode {
  return (
    <ChoiceField
      label={props.label}
      name={props.name}
      onChoose={props.onChoose}
      options={proofOptions(props.chosen, props.names)}
      start={props.chosen ?? ''}
    />
  );
}

export function SexField({ sex }: SexFieldProps): ReactNode {
  return (
    <ChoiceField
      label={treeChangesTexts.sex}
      name="edit-sex"
      options={sexOptions}
      start={sex ?? ''}
    />
  );
}

export function ShortField(props: ShortFieldProps): ReactNode {
  return (
    <TextField
      example={props.example}
      label={props.label}
      maximumLength={SHORT_TEXT_LENGTH}
      name={props.name}
      start={props.start}
    />
  );
}

type FactFieldsProps = { fact: WrittenFact; field: FactField; isOpen: boolean };

type NameFieldProps = { name: string };

type NotesFieldProps = { notes: ReadonlyArray<string> };

type ProofFieldProps = {
  chosen: Proof | null;
  label: string;
  name: string;
  names?: Readonly<Partial<Record<Proof, string>>> | undefined;
  onChoose?: ((value: string) => void) | undefined;
};

type SexFieldProps = { sex: Sex | null };

type ShortFieldProps = { example?: string | undefined; label: string; name: string; start: string };
