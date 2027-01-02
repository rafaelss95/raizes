import type { Environment } from '#source/infrastructure/cloudflare';
import { screenText } from '#source/client/texts/failures-texts';
import { brokenNoticeText } from '#source/copy';
import { storedFailures } from '#source/infrastructure/stored-failures';
import { openTreeAlerts } from '#source/infrastructure/tree-alerts';

export enum WeekPart {
  BROKEN = 'broken',
  STRANGE = 'strange',
}

export const noticeReaders: NoticeReaders = {
  [WeekPart.BROKEN]: [brokenNotices],
  [WeekPart.STRANGE]: [strangeNotices],
};

export async function noticesOf(
  environment: Environment,
  readers: ReadonlyArray<NoticeReader>,
): Promise<ReadonlyArray<WeekNotice>> {
  const lists = await Promise.all(readers.map((read) => read(environment)));
  return lists.flat();
}

async function brokenNotices(environment: Environment): Promise<ReadonlyArray<WeekNotice>> {
  const failures = await storedFailures(environment);
  return failures.map(({ count, firstAt, id, lastAt, screen }) => ({
    firstAt,
    id,
    isPrivate: false,
    lastAt,
    title: brokenNoticeText(screenText(screen), count),
  }));
}

async function strangeNotices(environment: Environment): Promise<ReadonlyArray<WeekNotice>> {
  const alerts = await openTreeAlerts(environment);
  return alerts.map(({ foundAt, hasLivingPerson, id, title }) => ({
    firstAt: foundAt,
    id,
    isPrivate: hasLivingPerson,
    lastAt: foundAt,
    title,
  }));
}

type NoticeReader = (environment: Environment) => Promise<ReadonlyArray<WeekNotice>>;

export type NoticeReaders = Record<WeekPart, ReadonlyArray<NoticeReader>>;

export type WeekNotice = {
  firstAt: string;
  id: string;
  isPrivate: boolean;
  lastAt: string;
  title: string;
};
