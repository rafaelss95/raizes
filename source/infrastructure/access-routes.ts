import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import {
  allowEmail,
  blockEmail,
  changeEmail,
  listAccessEmails,
} from '#source/infrastructure/access-emails';
import {
  AccessProfile,
  givenProfiles,
  isAdministratorProfile,
} from '#source/infrastructure/access-profile';
import { HttpStatus } from '#source/infrastructure/http-status';
import { decodedText } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { accessProfileOf, changeProfile } from '#source/infrastructure/stored-profiles';
import { ACCESS_PROFILES_PATH } from '#source/infrastructure/wire-format';

export const ACCESS_EMAILS_PATH = '/api/access-emails';
const guestProfiles = [AccessProfile.GUEST] as const;

export async function handleAccess(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (isOwner(environment, email)) {
    return pathname.startsWith(ACCESS_PROFILES_PATH)
      ? handleProfiles(environment, request, pathname, email)
      : handleAccessEmails(environment, request, pathname, email);
  }
  const isAddition = `${request.method} ${pathname}` === `POST ${ACCESS_EMAILS_PATH}`;
  if (isAddition && isAdministratorProfile(await accessProfileOf(environment, email))) {
    return allowEmail(environment, request, { email, profiles: guestProfiles });
  }
  throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
}

export function isAccessPath(pathname: string): boolean {
  return [ACCESS_EMAILS_PATH, ACCESS_PROFILES_PATH].some((path) => pathname.startsWith(path));
}

function handleAccessEmails(
  environment: Environment,
  request: Request,
  pathname: string,
  owner: string,
): Promise<Response> {
  const listed = decodedText(pathname.slice(ACCESS_EMAILS_PATH.length + 1)) ?? '';
  switch (`${request.method} ${String(listed.length > 0)}`) {
    case 'DELETE true':
      return blockEmail(environment, listed, owner);
    case 'GET false':
      return listAccessEmails(environment);
    case 'PATCH true':
      return changeEmail(environment, request, listed, owner);
    case 'POST false':
      return allowEmail(environment, request, { email: owner, profiles: givenProfiles });
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

function handleProfiles(
  environment: Environment,
  request: Request,
  pathname: string,
  owner: string,
): Promise<Response> {
  if (request.method === 'PUT') {
    const name = pathname.slice(ACCESS_PROFILES_PATH.length + 1);
    return changeProfile(environment, request, name, owner);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}
