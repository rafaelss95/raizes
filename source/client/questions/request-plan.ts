import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Search } from '#source/client/family/family-types';
import type { Question } from '#source/client/questions/questions';
import type { ResearchLog } from '#source/client/questions/research-log';
import { family } from '#source/client/family/family-store';
import { SearchOutcome } from '#source/client/family/family-types';
import { scopeOf } from '#source/client/family/person-scope';
import { ancestorDepths } from '#source/client/family/relatives';
import { QuestionSection } from '#source/client/questions/question-section';
import { isStillWaiting, questions } from '#source/client/questions/questions';
import { RequestReason } from '#source/client/questions/request-reason';
import { RequestState } from '#source/infrastructure/wire-format';

const REQUEST_LENGTH = 10;
const reasonOfSection = {
  [QuestionSection.FACTS]: RequestReason.FACTS,
  [QuestionSection.HYPOTHESES]: RequestReason.OTHER,
  [QuestionSection.PARENTAGE]: RequestReason.PROBABLE_LINK,
  [QuestionSection.PARENTS]: RequestReason.NEW_GENERATION,
  [QuestionSection.RELATIVES]: RequestReason.OTHER,
  [QuestionSection.UNKNOWN]: RequestReason.OTHER,
} satisfies Record<QuestionSection, RequestReason>;
const reasonRanks = {
  [RequestReason.NEW_GENERATION]: 0,
  [RequestReason.PROBABLE_LINK]: 0,
  [RequestReason.FACTS]: 1,
  [RequestReason.OTHER]: 2,
} satisfies Record<RequestReason, number>;

export function isReadSince({ empties, waitingSince }: RequestItem): boolean {
  return empties.some(({ createdAt }) => timeOf(createdAt) > timeOf(waitingSince));
}

export function requestPlan(log: ResearchLog): RequestPlan {
  const depths = ancestorDepths(family().startPersonId);
  const items = questions().map((question) => itemOf(question, log));
  const ranked = items
    .flatMap((item) => (isOpen(item) ? [{ item, ranks: ranksOf(item, depths) }] : []))
    .toSorted((one, other) => comparedRanks(one.ranks, other.ranks))
    .map(({ item }) => item);
  return {
    laterCount: Math.max(0, ranked.length - REQUEST_LENGTH),
    next: ranked.slice(0, REQUEST_LENGTH),
    waiting: items.filter(({ waitingSince }) => waitingSince != null),
  };
}

function comparedRanks(oneRanks: ReadonlyArray<number>, other: ReadonlyArray<number>): number {
  for (const [index, rank] of oneRanks.entries()) {
    const difference = rank - (other[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

function isOpen({ clues, question, waitingSince }: RequestItem): boolean {
  return waitingSince == null && (clues.length > 0 || question.section !== QuestionSection.UNKNOWN);
}

function isPriority({ personId }: Question): boolean {
  const scopeBranches = personId == null ? [] : scopeOf(personId);
  return family().branches.some(
    ({ id, isSearchPriority }) => isSearchPriority === true && scopeBranches.includes(id),
  );
}

function itemOf(question: Question, log: ResearchLog): RequestItem {
  const questionSearches = log.searches.filter(({ personIds }) => personIds.includes(question.id));
  const withOutcome = (outcome: SearchOutcome): ReadonlyArray<Search> =>
    questionSearches.filter((search) => search.outcome === outcome);
  return {
    clues: withOutcome(SearchOutcome.CLUE),
    empties: withOutcome(SearchOutcome.EMPTY),
    question,
    reason: reasonOfSection[question.section],
    waitingSince: pendingMoment(question, questionSearches, log),
  };
}

function latest(moments: ReadonlyArray<string>): string | null {
  return moments.toSorted((one, other) => timeOf(one) - timeOf(other)).at(-1) ?? null;
}

function ranksOf(
  { clues, question, reason }: RequestItem,
  depths: ReadonlyMap<string, number>,
): ReadonlyArray<number> {
  return [
    reasonRanks[reason],
    Number(!isPriority(question)),
    Number(clues.length === 0),
    depths.get(question.id) ?? Number.MAX_SAFE_INTEGER,
  ];
}

function timeOf(moment: string | null): number {
  return instantOrNull(moment ?? '')?.getTime() ?? 0;
}

function pendingMoment(
  { id }: Question,
  questionSearches: ReadonlyArray<Search>,
  { requests }: ResearchLog,
): string | null {
  const mark = requests.get(id);
  const momentsWith = (outcome: SearchOutcome, state: RequestState): ReadonlyArray<string> =>
    [
      questionSearches.flatMap((search) => (search.outcome === outcome ? [search.createdAt] : [])),
      mark?.state === state ? [mark.changedAt] : [],
    ].flat();
  const askedAt = latest(momentsWith(SearchOutcome.ASKED, RequestState.ASKED));
  const reopenedAt = latest(momentsWith(SearchOutcome.CLUE, RequestState.REOPENED));
  return askedAt != null && timeOf(askedAt) >= timeOf(reopenedAt) && isStillWaiting(id, askedAt)
    ? askedAt
    : null;
}

export type RequestItem = {
  clues: ReadonlyArray<Search>;
  empties: ReadonlyArray<Search>;
  question: Question;
  reason: RequestReason;
  waitingSince: string | null;
};

export type RequestPlan = {
  laterCount: number;
  next: ReadonlyArray<RequestItem>;
  waiting: ReadonlyArray<RequestItem>;
};
