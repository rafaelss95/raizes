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
  const documents = family().documents.filter(({ isClue }) => isClue !== true);
  return documents.flatMap((document) => {
    const record: unknown = valueAt(document, 'record');
    const years = yearsOf(document, record);
    return listAt(record, 'people').flatMap((cited) => {
      const match = valueAt(cited, 'match');
      return years.length === 0 ||
        valueAt(match, 'personId') !== personId ||
        valueAt(match, 'isProbable') === true
        ? []
        : [citationFrom(cited, years)];
    });
  });
}

function citationFrom(cited: unknown, years: ReadonlyArray<number>): Citation {
  const [age] = AGE_PATTERN.exec(String(valueAt(cited, 'age'))) ?? [];
  return {
    age: numberOrNull(age ?? ''),
    firstYear: Math.min(...years),
    isDeceased: valueAt(cited, 'isDeceased') === true,
    isPresent: actingRoles.has(valueAt(cited, 'role')) && valueAt(cited, 'isDeceased') !== true,
    lastYear: Math.max(...years),
    name: String(valueAt(cited, 'name')),
  };
}

function yearsOf({ year }: FamilyDocument, record: unknown): ReadonlyArray<number> {
  const facts = listAt(record, 'facts');
  const acts = facts.filter((fact) => valueAt(fact, 'kind') !== 'birth');
  const dates = (acts.length === 0 ? facts : acts).map((fact) => valueAt(fact, 'date'));
  const texts = [dates, year].flat().filter((date) => typeof date === 'string');
  return texts.flatMap((date) =>
    (date.match(YEAR_PATTERN) ?? []).map((written) => numberFrom(written)),
  );
}

export type Citation = {
  age: number | null;
  firstYear: number;
  isDeceased: boolean;
  isPresent: boolean;
  lastYear: number;
  name: string;
};
