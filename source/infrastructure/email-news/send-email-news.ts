import type { FamilyMember } from '#source/infrastructure/access-emails';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { MailSettings } from '#source/infrastructure/email-news/email-news-store';
import type { FamilyNews } from '#source/infrastructure/email-news/family-news';
import { familyMembers } from '#source/infrastructure/access-emails';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { digestFor, digestIds } from '#source/infrastructure/email-news/digest';
import { digestMessage } from '#source/infrastructure/email-news/digest-message';
import {
  isEmailNewsOn,
  mailSettings,
  storeToldIds,
  toldIds,
} from '#source/infrastructure/email-news/email-news-store';
import { familyNews } from '#source/infrastructure/email-news/family-news';
import { sendMail } from '#source/infrastructure/email-news/send-mail';
import { readNotificationIds } from '#source/infrastructure/read-notifications';
import { keepServerFailure } from '#source/infrastructure/site-failures';
import { weekMessage } from '#source/infrastructure/week-summary/week-message';
import { isEmptySummary, weekSummary } from '#source/infrastructure/week-summary/week-summary';
import { EMAIL_NEWS_PATH } from '#source/infrastructure/wire-format';

export async function sendEmailNews(environment: Environment): Promise<void> {
  const settings = mailSettings(environment);
  if (settings == null) {
    return;
  }
  const [members, news] = await Promise.all([familyMembers(environment), familyNews(environment)]);
  for (const member of members) {
    try {
      await sendTo(environment, settings, member, news);
    } catch (error) {
      await keepServerFailure(environment, error, EMAIL_NEWS_PATH);
    }
  }
}

async function sendTo(
  environment: Environment,
  settings: MailSettings,
  member: FamilyMember,
  news: FamilyNews,
): Promise<void> {
  const { administrator, email } = member;
  if (!(await isEmailNewsOn(environment, email))) {
    return;
  }
  const [earlierIds, readIds] = await Promise.all([
    toldIds(environment, email),
    readNotificationIds(environment, email),
  ]);
  if (administrator != null && isOwnerProfile(administrator.profile)) {
    await sendWeek(environment, settings, { earlierIds, email, news });
    return;
  }
  const digest = digestFor(member, news, new Set([earlierIds, [...readIds]].flat()));
  const ids = digestIds(digest);
  if (ids.length === 0) {
    return;
  }
  const { password, sender, siteAddress } = settings;
  const message = digestMessage(digest, { isTest: false, recipient: email, sender, siteAddress });
  await sendMail(message, password);
  const everything = digestFor(member, news, new Set());
  const recentIds = new Set(digestIds(everything));
  const keptIds = earlierIds.filter((id) => recentIds.has(id));
  await storeToldIds(environment, email, [keptIds, ids].flat());
}

async function sendWeek(
  environment: Environment,
  { password, sender, siteAddress }: MailSettings,
  { earlierIds, email, news }: WeekRecipient,
): Promise<void> {
  const summary = await weekSummary(environment, news);
  if (isEmptySummary(summary) || earlierIds.includes(summary.id)) {
    return;
  }
  const delivery = { isTest: false, recipient: email, sender, siteAddress };
  await sendMail(weekMessage(summary, delivery), password);
  await storeToldIds(environment, email, [summary.id]);
}

type WeekRecipient = { earlierIds: ReadonlyArray<string>; email: string; news: FamilyNews };
