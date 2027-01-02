import type { ReactNode, RefCallback } from 'react';
import { useMemo, useState } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { LinkChoice } from '#source/client/tree-changes/link-choices';
import { Form, Hint } from '#source/client/design-system/form';
import { List, ListLook } from '#source/client/design-system/list';
import { NoteBox } from '#source/client/design-system/note-box';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { Paragraph, TextSize, TextWeight } from '#source/client/design-system/typography';
import { family } from '#source/client/family/family-store';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { chosenIds } from '#source/client/tree-changes/link-choices';
import { removalOutcome } from '#source/client/tree-changes/link-removal';

const CHOICE_FIELD = 'choice';
export const REASON_FIELD = 'reason';
export const UNLINK_FORM = 'unlink-form';

export function UnlinkForm(props: UnlinkFormProps): ReactNode {
  const { choices, person } = props;
  const [[firstValue, firstText] = ['', '']] = choices;
  const [choice, setChoice] = useState(firstValue);
  return (
    <Form
      id={UNLINK_FORM}
      onSubmit={(form) => props.onSubmit(form, chosenIds(choice))}
      reference={props.reference}
    >
      <Paragraph size={TextSize.SIZE_15} weight={TextWeight.SEMIBOLD}>
        {person.name}
      </Paragraph>
      {choices.length === 1 ? (
        <Paragraph>{firstText}</Paragraph>
      ) : (
        <SelectField
          label={unlinkTexts.which}
          name={CHOICE_FIELD}
          onChange={setChoice}
          options={choices.map(([value, text]) => ({ text, value }))}
          value={choice}
        />
      )}
      <Outcome choice={choice} personId={person.id} />
      <TextAreaField
        example={unlinkTexts.reasonExample}
        label={unlinkTexts.reason}
        maximumLength={300}
        name={REASON_FIELD}
      />
      <Hint>{unlinkTexts.kept}</Hint>
    </Form>
  );
}

function Outcome({ choice, personId }: OutcomeProps): ReactNode {
  const { documentCount, leaving, staying } = useMemo(
    () => removalOutcome(family(), { personId, relativeIds: chosenIds(choice) }),
    [choice, personId],
  );
  return (
    <NoteBox part="outcome">
      <Paragraph weight={TextWeight.BOLD}>
        {leaving.length === 0 ? unlinkTexts.nobodyLeaves : unlinkTexts.leave(leaving.length)}
      </Paragraph>
      {leaving.length === 0 ? null : (
        <List.Root look={ListLook.BULLETED}>
          {leaving.map(({ id, name }) => (
            <List.Item key={id}>{name}</List.Item>
          ))}
        </List.Root>
      )}
      {staying.length === 0 ? null : (
        <Paragraph>{unlinkTexts.stay(staying.map(({ name }) => name))}</Paragraph>
      )}
      {documentCount === 0 ? null : (
        <Paragraph>{unlinkTexts.documentsLeave(documentCount)}</Paragraph>
      )}
    </NoteBox>
  );
}

type OutcomeProps = { choice: string; personId: string };

type UnlinkFormProps = {
  choices: ReadonlyArray<LinkChoice>;
  onSubmit: (form: HTMLFormElement, relativeIds: ReadonlyArray<string>) => void;
  person: Person;
  reference: RefCallback<HTMLFormElement>;
};
