import type { Environment } from '#source/infrastructure/cloudflare';
import type { FamilyNews } from '#source/infrastructure/email-news/family-news';
import type { TreeNews } from '#source/infrastructure/email-news/tree-news';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import type { SummaryWeek } from '#source/infrastructure/week-summary/summary-week';
import type { NoticeReaders, WeekNotice } from '#source/infrastructure/week-summary/week-notices';
import { withEvents } from '#source/infrastructure/stored-suggestions';
import { isByEnd, isInWeek, summaryWeek } from '#source/infrastructure/week-summary/summary-week';
import {
  noticeReaders,
  noticesOf,
  WeekPart,
} from '#source/infrastructure/week-summary/week-notices';
import { SuggestionStatus, wireFields } from '#source/infrastructure/wire-format';

const DAY_LENGTH = 10;
const SUMMARY_ID_PREFIX = 'week-summary-';
const statusesToHandle: ReadonlySet<unknown> = new Set([
  SuggestionStatus.APPROVED,
  SuggestionStatus.PENDING,
]);

export function isEmptySummary({ added, broken, strange, waiting, week }: WeekSummary): boolean {
  const waitingItems = waiting.filter(({ createdAt }) => isByEnd(week, createdAt));
  return [added, broken, strange, waitingItems].every(({ length }) => length === 0);
}

export async function weekSummary(
  environment: Environment,
  { suggestions, treeItems }: FamilyNews,
  readers: NoticeReaders = noticeReaders,
): Promise<WeekSummary> {
  const week = summaryWeek(new Date());
  const [broken, strange] = await Promise.all([
    noticesOf(environment, readers[WeekPart.BROKEN]),
    noticesOf(environment, readers[WeekPart.STRANGE]),
  ]);
  const isOfWeek = ({ firstAt, lastAt }: WeekNotice): boolean => isInWeek(week, firstAt, lastAt);
  return {
    added: treeItems.filter(({ createdAt }) => isInWeek(week, createdAt)),
    broken: broken.filter((notice) => isOfWeek(notice)),
    id: `${SUMMARY_ID_PREFIX}${week.end.toISOString().slice(0, DAY_LENGTH)}`,
    strange: strange.filter((notice) => isOfWeek(notice)),
    waiting: suggestions.flatMap((stored) => waitingFrom(stored)),
    week,
  };
}

function waitingFrom(stored: StoredSuggestion): ReadonlyArray<WaitingSuggestion> {
  const { suggestion } = stored;
  const status = withEvents(stored)[wireFields.status];
  return statusesToHandle.has(status)
    ? [
        {
          authorName: String(suggestion[wireFields.author]),
          createdAt: String(suggestion[wireFields.createdAt]),
          id: String(suggestion[wireFields.id]),
          isApproved: status === SuggestionStatus.APPROVED,
          subject: String(suggestion[wireFields.personName]),
        },
      ]
    : [];
}

export type WaitingSuggestion = {
  authorName: string;
  createdAt: string;
  id: string;
  isApproved: boolean;
  subject: string;
};

export type WeekSummary = {
  added: ReadonlyArray<TreeNews>;
  broken: ReadonlyArray<WeekNotice>;
  id: string;
  strange: ReadonlyArray<WeekNotice>;
  waiting: ReadonlyArray<WaitingSuggestion>;
  week: SummaryWeek;
};
