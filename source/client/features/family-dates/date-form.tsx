import type { ReactNode } from 'react';
import { useId, useMemo, useState } from 'react';
import type { TypedDate } from '#source/client/birthdays/birth-date';
import type { WrittenForm } from '#source/client/forms/written-form';
import { DateField, birthDateProblem } from '#source/client/birthdays/birth-date';
import { closeDateForm, saveDate } from '#source/client/birthdays/date-store';
import { readToldDates } from '#source/client/birthdays/told-dates';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { DigitRow } from '#source/client/design-system/digit-row';
import { FormMessage, StatusTone } from '#source/client/design-system/form';
import { FormActions, InlineForm } from '#source/client/design-system/inline-form';
import { SenderFields } from '#source/client/features/common/sender-fields';
import {
  nameFieldOf,
  SenderField,
  senderFieldId,
  senderNameIn,
} from '#source/client/forms/sender-choice';
import { submittedForm, textIn } from '#source/client/forms/written-form';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';

const dateFields = [
  { example: '14', label: birthdaysCopy.dayLabel, length: 2, name: DateField.DAY },
  { example: '08', label: birthdaysCopy.monthLabel, length: 2, name: DateField.MONTH },
  { example: '1960', label: birthdaysCopy.yearLabel, length: 4, name: DateField.YEAR },
];

export function DateForm({ id, name }: DateFormProps): ReactNode {
  const formId = useId();
  const [status, setStatus] = useState({ text: '', tone: StatusTone.QUIET });
  const [isSending, setIsSending] = useState(false);
  const toldDate = useMemo(() => readToldDates().get(id), [id]);
  const send = async (form: HTMLFormElement): Promise<void> => {
    const written = submittedForm(form);
    const date = typedDate(written);
    const problem = problemOf(written, date, formId);
    if (problem != null) {
      setStatus({ text: problem.text, tone: StatusTone.ERROR });
      focusField(form, problem.field);
      return;
    }
    setIsSending(true);
    setStatus({ text: birthdaysCopy.saving, tone: StatusTone.QUIET });
    const failure = await saveDate({ author: senderNameIn(written), date, id });
    setIsSending(false);
    setStatus({ text: failure ?? '', tone: StatusTone.ERROR });
  };
  return (
    <InlineForm
      id={formId}
      label={name}
      onSubmit={(form) => {
        if (!isSending) {
          send(form).catch(ignoreFailure);
        }
      }}
    >
      <DigitRow
        fields={dateFields.map(({ example, label, length, name: field }) => ({
          example,
          label,
          length,
          name: field,
          start: String(toldDate?.[field] ?? ''),
        }))}
      />
      <SenderFields formId={formId} />
      <FormMessage text={status.text} tone={status.tone} />
      <FormActions>
        <Button onPress={closeDateForm}>{birthdaysCopy.cancel}</Button>
        <Button isDisabled={isSending} kind={ButtonKind.SUBMIT} look={ButtonLook.PRIMARY}>
          {birthdaysCopy.save}
        </Button>
      </FormActions>
    </InlineForm>
  );
}

function focusField(form: HTMLFormElement, name: string): void {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLElement) {
    field.focus();
  }
}

function problemOf(written: WrittenForm, date: TypedDate, formId: string): FieldProblem | null {
  const problem = birthDateProblem(date, new Date());
  if (problem != null) {
    return problem;
  }
  return senderNameIn(written).length === 0
    ? {
        field: senderFieldId(formId, nameFieldOf(textIn(written, SenderField.PERSON))),
        text: birthdaysCopy.senderMissing,
      }
    : null;
}

function typedDate(written: WrittenForm): TypedDate {
  return {
    [DateField.DAY]: textIn(written, DateField.DAY),
    [DateField.MONTH]: textIn(written, DateField.MONTH),
    [DateField.YEAR]: textIn(written, DateField.YEAR),
  };
}

type DateFormProps = { id: string; name: string };

type FieldProblem = { field: string; text: string };
