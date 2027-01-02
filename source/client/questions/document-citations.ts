import { numberFrom, numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { FamilyDocument } from '#source/client/family/family-types';
import { listAt } from '#source/client/app/api-client';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { greatest, least } from '#source/domain/extremes';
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

enum CitedState {
  DECEASED = 'deceased',
  MENTIONED = 'mentioned',
  PRESENT = 'present',
}

const citationsByPerson = rememberedByFamily(() => {
  const documents = family().documents.filter(({ isClue }) => isClue !== true);
  return groupedBy(
    documents.flatMap((document) => personCitations(document)),
    ({ personId }) => personId,
  );
});

export function citationsOf(personId: string): ReadonlyArray<Citation> {
  return citationsByPerson().get(personId) ?? [];
}

export function isDeadIn({ state }: Citation): boolean {
  return state === CitedState.DECEASED;
}

export function isPresentIn({ state }: Citation): boolean {
  return state === CitedState.PRESENT;
}

function citationFrom(cited: unknown, years: ReadonlyArray<number>): Citation {
  const [age] = AGE_PATTERN.exec(String(valueAt(cited, 'age'))) ?? [];
  return {
    age: numberOrNull(age ?? ''),
    firstYear: least(years),
    lastYear: greatest(years),
    name: String(valueAt(cited, 'name')),
    state: citedState(cited),
  };
}

function citedState(cited: unknown): CitedState {
  if (valueAt(cited, 'isDeceased') === true) {
    return CitedState.DECEASED;
  }
  return actingRoles.has(valueAt(cited, 'role')) ? CitedState.PRESENT : CitedState.MENTIONED;
}

function personCitations(document: FamilyDocument): ReadonlyArray<PersonCitation> {
  const record: unknown = valueAt(document, 'record');
  const years = yearsOf(document, record);
  return listAt(record, 'people').flatMap((cited) => {
    const match = valueAt(cited, 'match');
    const personId = valueAt(match, 'personId');
    return years.length === 0 ||
      typeof personId !== 'string' ||
      valueAt(match, 'isProbable') === true
      ? []
      : [{ ...citationFrom(cited, years), personId }];
  });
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
  lastYear: number;
  name: string;
  state: CitedState;
};

type CitedPerson = { personId: string };

type PersonCitation = Citation & CitedPerson;
