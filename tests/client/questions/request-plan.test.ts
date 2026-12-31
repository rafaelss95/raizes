import { beforeEach, expect, test } from 'vitest';
import type { Search } from '#source/client/family/family-types';
import type { ResearchLog } from '#source/client/questions/research-log';
import { setFamily } from '#source/client/family/family-store';
import { SearchOutcome } from '#source/client/family/family-types';
import { isReadSince, requestPlan } from '#source/client/questions/request-plan';
import { RequestReason } from '#source/client/questions/request-reason';
import { RequestState } from '#source/infrastructure/wire-format';
import { questionFamily } from '#tests/support/question-family';

const FIRST = '2126-01-01T00:00:00Z';
const SECOND = '2126-01-02T00:00:00Z';
const THIRD = '2126-01-03T00:00:00Z';
const untouched: ResearchLog = { requests: new Map(), searches: [] };

beforeEach(() => {
  setFamily(questionFamily());
});

function search(outcome: SearchOutcome, createdAt: string, id = 'elder'): Search {
  return { createdAt, outcome, personIds: [id], text: 'Livro 1.' };
}

function nextIds(log: ResearchLog): ReadonlyArray<string> {
  return requestPlan(log).next.map(({ question }) => question.id);
}

test('puts first what opens a generation, and leaves out who has no path to search', () => {
  const { laterCount, next, waiting } = requestPlan(untouched);
  expect(next.map(({ question, reason }) => [question.id, reason])).toStrictEqual([
    ['elder', RequestReason.NEW_GENERATION],
    ['grandfather', RequestReason.FACTS],
    ['alone', RequestReason.OTHER],
  ]);
  expect(laterCount).toBe(0);
  expect(waiting).toHaveLength(0);
});

test('puts the priority branch before the rest', () => {
  const family = questionFamily({ father: '', mother: '' });
  const branches = family.branches.map((branch) => ({ ...branch, isSearchPriority: true }));
  setFamily({ ...family, branches });
  expect(nextIds(untouched).at(0)).toBe('grandfather');
});

test('brings in someone without a path once there is a clue', () => {
  const log = { ...untouched, searches: [search(SearchOutcome.CLUE, FIRST, 'cousin')] };
  expect(nextIds(untouched)).not.toContain('cousin');
  expect(nextIds(log)).toContain('cousin');
});

test('does not ask twice, and a search that found nothing does not reopen it', () => {
  const searches = [search(SearchOutcome.ASKED, FIRST), search(SearchOutcome.EMPTY, SECOND)];
  const { next, waiting } = requestPlan({ ...untouched, searches });
  expect(next.map(({ question }) => question.id)).not.toContain('elder');
  expect(waiting.map(({ question }) => question.id)).toStrictEqual(['elder']);
  expect(waiting.map((item) => isReadSince(item))).toStrictEqual([true]);
});

test('asks again after a new clue or the choice of the owner', () => {
  const asked = search(SearchOutcome.ASKED, FIRST);
  const clue = search(SearchOutcome.CLUE, SECOND);
  const mark = { changedAt: SECOND, state: RequestState.REOPENED };
  expect(nextIds({ ...untouched, searches: [asked, clue] })).toContain('elder');
  expect(nextIds({ requests: new Map([['elder', mark]]), searches: [asked] })).toContain('elder');
});

test('waits again when the mark is newer than the clue', () => {
  const mark = { changedAt: THIRD, state: RequestState.ASKED };
  const log = {
    requests: new Map([['elder', mark]]),
    searches: [search(SearchOutcome.CLUE, SECOND)],
  };
  expect(nextIds(log)).not.toContain('elder');
});
