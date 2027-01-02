import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { DateRow } from '#source/client/design-system/text-field';

const LETTERS_PATTERN = /\D/gu;

export function DigitRow(props: DigitRowProps): ReactNode {
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <DateRow>
      {props.fields.map(({ example, label, length, name, start }, index) => (
        <label className="field-label" key={name}>
          {label}
          <input
            autoComplete="off"
            className="ui-input"
            defaultValue={start}
            inputMode="numeric"
            maxLength={length}
            name={name}
            onInput={({ currentTarget }) =>
              keepDigits(currentTarget, props.fields[index + 1]?.name ?? null)
            }
            placeholder={example}
            ref={index === 0 ? first : null}
            type="text"
          />
        </label>
      ))}
    </DateRow>
  );
}

function keepDigits(field: HTMLInputElement, nextName: string | null): void {
  const digits = field.value.replaceAll(LETTERS_PATTERN, '');
  Object.assign(field, { value: digits });
  const next = nextName == null ? null : field.form?.elements.namedItem(nextName);
  if (digits.length === field.maxLength && next instanceof HTMLElement) {
    next.focus();
  }
}

type DigitField = { example: string; label: string; length: number; name: string; start: string };

type DigitRowProps = { fields: ReadonlyArray<DigitField> };
