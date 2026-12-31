import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import { ownerRights } from '#source/infrastructure/administrators';
import { digestFor } from '#source/infrastructure/email-news/digest';
import { digestMessage } from '#source/infrastructure/email-news/digest-message';
import {
  isEmailNewsOn,
  mailSettings,
  storeEmailChoice,
} from '#source/infrastructure/email-news/email-news-store';
import { familyNews } from '#source/infrastructure/email-news/send-email-news';
import { sendMail } from '#source/infrastructure/email-news/send-mail';
import { logFailure } from '#source/infrastructure/failure-log';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { linkedPersonId } from '#source/infrastructure/stored-profiles';
import { RateName } from '#source/infrastructure/wire-format';

const MAXIMUM_TEST_COUNT = 5;

export async function chooseEmailNews(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const isOn = valueAt(await sentBody(request), 'isOn');
  if (typeof isOn !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  await storeEmailChoice(environment, email, isOn);
  return successResponse({ isOn });
}

export async function sendTestEmail(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  const settings = mailSettings(environment);
  if (settings == null) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.emailNews.setupMissing);
  }
  await requireRate(environment, request, RateName.EMAIL_NEWS, MAXIMUM_TEST_COUNT);
  const [news, personId] = await Promise.all([
    familyNews(environment),
    linkedPersonId(environment, email),
  ]);
  const { password, sender, siteAddress } = settings;
  const owner = { administrator: ownerRights(email), email, hears: (): boolean => true, personId };
  const digest = digestFor(owner, news, new Set());
  const delivery = { isTest: true, recipient: email, sender, siteAddress };
  try {
    await sendMail(digestMessage(digest, delivery), password);
  } catch (error) {
    logFailure(error);
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.emailNews.sendFailure);
  }
  return successResponse({ email });
}

export async function showEmailNews(environment: Environment, email: string): Promise<Response> {
  const isAvailable = mailSettings(environment) != null;
  return successResponse({
    canTest: isAvailable && isOwner(environment, email),
    isAvailable,
    isOn: await isEmailNewsOn(environment, email),
  });
}
