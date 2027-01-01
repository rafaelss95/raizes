import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import {
  allowEmail,
  blockEmail,
  changeEmail,
  listAccessEmails,
} from '#source/infrastructure/access-emails';
import { HttpStatus } from '#source/infrastructure/http-status';
import { decodedText } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { changeProfile } from '#source/infrastructure/stored-profiles';
import { ACCESS_PROFILES_PATH } from '#source/infrastructure/wire-format';

export const ACCESS_EMAILS_PATH = '/api/access-emails';

export function handleAccess(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  return pathname.startsWith(ACCESS_PROFILES_PATH)
    ? handleProfiles(environment, request, pathname, email)
    : handleAccessEmails(environment, request, pathname, email);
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
      return allowEmail(environment, request, owner);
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
