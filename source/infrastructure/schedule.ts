import type { Environment } from '#source/infrastructure/cloudflare';
import { makeDailyCopy, tellMissingCopy } from '#source/infrastructure/backups/daily-copy';
import { sendEmailNews } from '#source/infrastructure/email-news/send-email-news';
import { checkTree } from '#source/infrastructure/tree-alerts';

const LAST_RUN_HOUR = 12;
const TREE_WATCH_HOUR = 9;
const SUNDAY = 0;

export async function runSchedule(environment: Environment, now: Date): Promise<void> {
  const hasCopy = await makeDailyCopy(environment, now);
  const hour = now.getUTCHours();
  if (hour === TREE_WATCH_HOUR) {
    await checkTree(environment);
  }
  if (hour !== LAST_RUN_HOUR) {
    return;
  }
  if (!hasCopy) {
    await tellMissingCopy(environment);
  }
  if (now.getUTCDay() === SUNDAY) {
    await sendEmailNews(environment);
  }
}
