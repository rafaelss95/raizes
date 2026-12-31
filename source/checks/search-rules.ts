import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Family } from '#source/client/family/family-types';
import { SearchOutcome } from '#source/client/family/family-types';
import { withoutHealth } from '#source/client/texts/health-texts';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';

const headedOutcomes = new Set<unknown>([SearchOutcome.DISCARDED, SearchOutcome.FOUND]);
const outcomes = new Set<unknown>(Object.values(SearchOutcome));

export function searchesIn(text: string): ReadonlyArray<unknown> | null {
  const written = parsedJson(text);
  return Array.isArray(written)
    ? written.flatMap((entry: unknown) => {
        const search = cleanSearch(entry);
        return isBlank(search) ? [] : [search];
      })
    : null;
}

export function searchProblems(
  { hypotheses, people }: Family,
  searches: ReadonlyArray<unknown>,
): ReadonlyArray<string> {
  const known = new Set<unknown>([hypotheses, people].flat().map(({ id }) => id));
  return searches.flatMap((search, index) => {
    const problem = problemOf(search, known);
    return problem == null ? [] : [`Search ${String(index + 1)} of the family data ${problem}`];
  });
}

function cleanSearch(entry: unknown): unknown {
  return isRecord(entry) && typeof entry.text === 'string'
    ? { ...entry, text: withoutHealth(entry.text) }
    : entry;
}

function isBlank(entry: unknown): boolean {
  return isRecord(entry) && typeof entry.text === 'string' && entry.text.length === 0;
}

function isHeadless(search: unknown): boolean {
  return (
    headedOutcomes.has(valueAt(search, 'outcome')) &&
    ['place', 'title'].some((key) => valueAt(search, key) == null)
  );
}

function problemOf(search: unknown, known: ReadonlySet<unknown>): string | null {
  const createdAt = valueAt(search, 'createdAt');
  const personIds = valueAt(search, 'personIds');
  if (!outcomes.has(valueAt(search, 'outcome'))) {
    return 'has an unknown outcome';
  } else if (typeof createdAt !== 'string' || instantOrNull(createdAt) == null) {
    return 'has no moment';
  } else if (isHeadless(search)) {
    return 'has no place or no title';
  }
  return Array.isArray(personIds) && personIds.length > 0 && personIds.every((id) => known.has(id))
    ? textProblem(valueAt(search, 'text'))
    : 'is about nobody in the tree';
}

function textProblem(text: unknown): string | null {
  if (typeof text !== 'string' || text.length === 0) {
    return 'has no text';
  }
  return withoutHealth(text) === text ? null : 'speaks of health';
}
