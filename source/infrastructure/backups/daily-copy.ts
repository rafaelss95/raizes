import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { removeOldMonths } from '#source/infrastructure/backups/bucket';
import { dayOf } from '#source/infrastructure/backups/copy-names';
import { storeCopy } from '#source/infrastructure/backups/store-copy';
import { storedCopies } from '#source/infrastructure/backups/stored-copies';
import { mailSettings } from '#source/infrastructure/email-news/email-news-store';
import { sendMail } from '#source/infrastructure/email-news/send-mail';
import { logFailure } from '#source/infrastructure/failure-log';
import { ownersOf } from '#source/infrastructure/owners';

const BACKUPS_SEARCH = '?backups';

export async function makeDailyCopy(environment: Environment, now: Date): Promise<boolean> {
  const { BACKUPS: bucket } = environment;
  if (bucket == null) {
    return true;
  }
  const day = dayOf(now);
  try {
    const copies = await storedCopies(bucket);
    if (copies.some(({ name }) => name === day)) {
      return true;
    }
    if ((await storeCopy(environment, bucket, day)) == null) {
      return false;
    }
  } catch (error) {
    logFailure(error);
    return false;
  }
  try {
    await removeOldMonths(bucket, now);
  } catch (error) {
    logFailure(error);
  }
  return true;
}

export async function tellMissingCopy(environment: Environment): Promise<void> {
  const settings = mailSettings(environment);
  if (settings == null) {
    return;
  }
  const { password, sender, siteAddress } = settings;
  const { failureSubject, failureText, open } = copy.backups;
  const address = new URL(BACKUPS_SEARCH, siteAddress).href;
  for (const recipient of ownersOf(environment)) {
    try {
      await sendMail(
        {
          html: `<p>${failureText}</p><p><a href="${address}">${open}</a></p>`,
          recipient,
          sender,
          senderName: copy.text.siteName,
          stopAddress: address,
          subject: failureSubject,
          text: `${failureText}\n\n${open}: ${address}`,
        },
        password,
      );
    } catch (error) {
      logFailure(error);
    }
  }
}
