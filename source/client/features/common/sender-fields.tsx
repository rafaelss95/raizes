import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { SenderChoice } from '#source/client/forms/sender-choice';
import { FieldPair, NameChanger } from '#source/client/design-system/inline-form';
import { noop } from '#source/client/design-system/noop';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { peopleWithAccess } from '#source/client/family/people-list';
import { optionSearch } from '#source/client/features/common/option-search';
import {
  OTHER_PERSON,
  nameFieldOf,
  senderChoice,
  SenderField,
  senderFieldId,
  storedSender,
  viewerName,
} from '#source/client/forms/sender-choice';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';
import { senderCopy } from '#source/client/texts/forms-texts';

const NAME_COMPLETION = 'name';

export function SenderChanger({ sender }: SenderChangerProps): ReactNode {
  const { handleNameChange, isLocked } = sender;
  return isLocked ? (
    <NameChanger onPress={handleNameChange}>{birthdaysCopy.changeName}</NameChanger>
  ) : null;
}

export function SenderFields({ formId }: SenderFieldsProps): ReactNode {
  const sender = useSender(formId);
  return (
    <>
      <FieldPair>
        <SenderName example={birthdaysCopy.otherSenderExample} formId={formId} sender={sender} />
      </FieldPair>
      <SenderChanger sender={sender} />
    </>
  );
}

export function SenderName({ example, formId, sender }: SenderNameProps): ReactNode {
  const { handleChoice, isLocked, otherName, personId } = sender;
  const lock = isLocked ? senderCopy.lockedName : undefined;
  const options = useMemo(() => senderOptions(), []);
  return (
    <>
      <SelectField
        id={senderFieldId(formId, SenderField.PERSON)}
        label={birthdaysCopy.senderLabel}
        lock={lock}
        name={SenderField.PERSON}
        onChange={handleChoice}
        options={options}
        search={optionSearch}
        value={personId}
      />
      <TextField
        completion={NAME_COMPLETION}
        example={example}
        id={senderFieldId(formId, SenderField.OTHER)}
        isHidden={personId !== OTHER_PERSON}
        key={String(isLocked)}
        label={birthdaysCopy.otherSender}
        lock={lock}
        maximumLength={80}
        name={SenderField.OTHER}
        start={otherName}
      />
    </>
  );
}

export function useSender(formId: string): Sender {
  const [sender, setSender] = useState(startSender);
  const requestFocus = useRequestedFocus();
  return {
    ...sender,
    handleChoice: (personId): void => {
      setSender({ ...sender, personId });
      if (personId === OTHER_PERSON) {
        requestFocus(senderFieldId(formId, SenderField.OTHER));
      }
    },
    handleNameChange: (): void => {
      const choice = senderChoice(viewerName());
      setSender({ ...choice, isLocked: false });
      requestFocus(senderFieldId(formId, nameFieldOf(choice.personId)));
    },
  };
}

function senderOptions(): ReadonlyArray<SenderOption> {
  return [
    peopleWithAccess().map(({ id, name }) => ({ text: name, value: id })),
    [{ text: senderCopy.otherPerson, value: OTHER_PERSON }],
  ].flat();
}

function useRequestedFocus(): (fieldId: string) => void {
  const [focus, setFocus] = useState<RequestedFocus | null>(null);
  useEffect(() => {
    if (focus == null) {
      return noop;
    }
    const focusField = (): void =>
      document
        .querySelector<HTMLElement>(`#${CSS.escape(focus.fieldId)}`)
        ?.focus({ preventScroll: true });
    focusField();
    const frame = requestAnimationFrame(focusField);
    return (): void => cancelAnimationFrame(frame);
  }, [focus]);
  return (fieldId) => setFocus({ fieldId });
}

function startSender(): SenderState {
  const stored = storedSender();
  return { ...senderChoice(stored ?? viewerName()), isLocked: stored != null };
}

type RequestedFocus = { fieldId: string };

export type Sender = SenderHandlers & SenderState;

type SenderChangerProps = { sender: Sender };

type SenderFieldsProps = { formId: string };

type SenderHandlers = { handleChoice: (personId: string) => void; handleNameChange: () => void };

type SenderLock = { isLocked: boolean };

type SenderNameProps = { example?: string | undefined; formId: string; sender: Sender };

type SenderOption = { text: string; value: string };

type SenderState = SenderChoice & SenderLock;
