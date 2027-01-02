import type { ReactNode } from 'react';
import type { RecollectionKind } from '#source/client/recollections/recollection-kind';
import { FormSize } from '#source/client/design-system/form-size';
import { DateRow, InputKind, TextField } from '#source/client/design-system/text-field';
import { Leading, Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { AnswerField, fieldName } from '#source/client/recollections/answer-field';
import { AnswerShape, answerShapeOf } from '#source/client/recollections/recollection-kind';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';
import { recollectionTexts } from '#source/client/texts/recollection-texts';

const EXAMPLE_YEAR = 1958;
const dateFields = [
  { example: '14', field: AnswerField.DAY, label: birthdaysCopy.dayLabel, length: 2 },
  { example: '08', field: AnswerField.MONTH, label: birthdaysCopy.monthLabel, length: 2 },
  { example: '1960', field: AnswerField.YEAR, label: birthdaysCopy.yearLabel, length: 4 },
];

export function AnswerFields({ hasChoices, kind }: AnswerFieldsProps): ReactNode {
  switch (answerShapeOf(kind)) {
    case AnswerShape.CITY:
      return (
        <AnswerText
          example={recollectionTexts.cityExample}
          field={AnswerField.TEXT}
          label={hasChoices ? recollectionTexts.cityLabel : recollectionTexts.cityLabelAlone}
        />
      );
    case AnswerShape.DAY:
      return <DayFields />;
    case AnswerShape.PARENTS:
      return (
        <>
          <AnswerText field={AnswerField.MOTHER} label={recollectionTexts.mother} />
          <AnswerText field={AnswerField.FATHER} label={recollectionTexts.father} />
          <LargeHint>{recollectionTexts.parentHint}</LargeHint>
        </>
      );
    case AnswerShape.YEAR:
      return (
        <AnswerText
          example={recollectionTexts.dateExample(EXAMPLE_YEAR)}
          field={AnswerField.TEXT}
          label={hasChoices ? recollectionTexts.dateLabel : recollectionTexts.dateLabelAlone}
        />
      );
  }
}

export function LargeHint({ children }: LargeHintProps): ReactNode {
  return (
    <Paragraph leading={Leading.EVEN} size={TextSize.SIZE_16} tone={TextTone.SOFT}>
      {children}
    </Paragraph>
  );
}

function AnswerText({ example, field, label }: AnswerTextProps): ReactNode {
  return (
    <TextField
      example={example}
      label={label}
      maximumLength={200}
      name={fieldName(field)}
      size={FormSize.LARGE}
    />
  );
}

function DayFields(): ReactNode {
  return (
    <>
      <DateRow>
        {dateFields.map(({ example, field, label, length }) => (
          <TextField
            example={example}
            key={field}
            kind={InputKind.NUMBER}
            label={label}
            maximumLength={length}
            name={fieldName(field)}
            size={FormSize.LARGE}
          />
        ))}
      </DateRow>
      <LargeHint>{recollectionTexts.dayHint}</LargeHint>
    </>
  );
}

type AnswerFieldsProps = { hasChoices: boolean; kind: RecollectionKind };

type AnswerTextProps = { example?: string; field: AnswerField; label: string };

type LargeHintProps = { children: string };
