import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import type { Environment } from '#source/infrastructure/cloudflare';
import { dayOf } from '#source/infrastructure/backups/copy-names';
import { storedCopies } from '#source/infrastructure/backups/stored-copies';
import { logFailure } from '#source/infrastructure/failure-log';

const LAST_TRY_IN_MILLISECONDS = 46_800_000;

export async function lateCopyDay(environment: Environment, now: Date): Promise<string | null> {
  if (environment.BACKUPS == null) {
    return null;
  }
  const expected = new Date(now.getTime() - LAST_TRY_IN_MILLISECONDS);
  const day = dayOf(expected);
  const dayStart = instantFrom(`${day}T00:00:00.000Z`);
  try {
    const copies = await storedCopies(environment.BACKUPS);
    if (copies.some(({ createdAt }) => instantFrom(createdAt).getTime() >= dayStart.getTime())) {
      return null;
    }
  } catch (error) {
    logFailure(error);
  }
  return day;
}
