import { numberFrom, numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { FamilyDocument } from '#source/client/family/family-types';
import { listAt } from '#source/client/app/api-client';
import { family } from '#source/client/family/family-store';
import { valueAt } from '#source/infrastructure/json-values';

const AGE_PATTERN = /\d+(?= anos)/u;
const YEAR_PATTERN = /\d{4}/gu;
const actingRoles = new Set<unknown>([
  'author',
  'bride',
  'godfather',
  'godmother',
  'groom',
  'head',
  'informant',
  'resident',
  'witness',
]);

export function citationsOf(personId: string): ReadonlyArray<Citation> {
  return family().documents.flatMap((document) => {
    const record: unknown = valueAt(document, 'record');
    const [year] = yearsOf(document, record).toSorted((one, other) => other - one);
    return listAt(record, 'people').flatMap((cited) => {
      const match = valueAt(cited, 'match');
      return year == null ||
        valueAt(match, 'personId') !== personId ||
        valueAt(match, 'isProbable') === true
        ? []
        : [citationFrom(cited, year)];
    });
  });
}

function citationFrom(cited: unknown, year: number): Citation {
  const [age] = AGE_PATTERN.exec(String(valueAt(cited, 'age'))) ?? [];
  return {
    age: numberOrNull(age ?? ''),
    isDeceased: valueAt(cited, 'isDeceased') === true,
    isPresent: actingRoles.has(valueAt(cited, 'role')) && valueAt(cited, 'isDeceased') !== true,
    name: String(valueAt(cited, 'name')),
    year,
  };
}

function yearsOf({ year }: FamilyDocument, record: unknown): ReadonlyArray<number> {
  const dates = listAt(record, 'facts').map((fact) => valueAt(fact, 'date'));
  const texts = [dates, year].flat().filter((date) => typeof date === 'string');
  return texts.flatMap((date) =>
    (date.match(YEAR_PATTERN) ?? []).map((written) => numberFrom(written)),
  );
}

export type Citation = {
  age: number | null;
  isDeceased: boolean;
  isPresent: boolean;
  name: string;
  year: number;
};
