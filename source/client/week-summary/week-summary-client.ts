import { callApi, listAt, textAt } from '#source/client/app/api-client';
import { valueAt } from '#source/infrastructure/json-values';
import { WEEK_SUMMARY_PATH } from '#source/infrastructure/wire-format';

export async function loadWeekSummary(): Promise<LoadedWeek> {
  const { body, failure } = await callApi(WEEK_SUMMARY_PATH);
  if (failure != null) {
    return { failure, week: null };
  }
  const week = {
    addedIds: listAt(body, 'addedIds').filter((id) => typeof id === 'string'),
    broken: listAt(body, 'broken').map((entry) => noticeFrom(entry)),
    end: textAt(body, 'end'),
    start: textAt(body, 'start'),
    strange: listAt(body, 'strange').map((entry) => noticeFrom(entry)),
    waiting: listAt(body, 'waiting').map((entry) => ({
      authorName: textAt(entry, 'authorName'),
      createdAt: textAt(entry, 'createdAt'),
      id: textAt(entry, 'id'),
      isApproved: valueAt(entry, 'isApproved') === true,
      subject: textAt(entry, 'subject'),
    })),
  };
  return { failure, week };
}

function noticeFrom(entry: unknown): ShownNotice {
  const [createdAt, id, title] = [
    textAt(entry, 'lastAt'),
    textAt(entry, 'id'),
    textAt(entry, 'title'),
  ];
  return { createdAt, id, title };
}

type FailedWeek = { failure: string; week: null };

type LoadedWeek = FailedWeek | ReadWeek;

type ReadWeek = { failure: null; week: ShownWeek };

export type ShownNotice = { createdAt: string; id: string; title: string };

type ShownWaiting = {
  authorName: string;
  createdAt: string;
  id: string;
  isApproved: boolean;
  subject: string;
};

export type ShownWeek = {
  addedIds: ReadonlyArray<string>;
  broken: ReadonlyArray<ShownNotice>;
  end: string;
  start: string;
  strange: ReadonlyArray<ShownNotice>;
  waiting: ReadonlyArray<ShownWaiting>;
};
