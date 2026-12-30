import type { Environment } from '#source/infrastructure/cloudflare';
import type { RateName } from '#source/infrastructure/wire-format';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { numberOf } from '#source/infrastructure/json-values';
import { KeyPrefix, UNKNOWN_ORIGIN } from '#source/infrastructure/wire-format';

const BYTE_TEXT_LENGTH = 2;
const HEXADECIMAL_BASE_NUMBER = 16;
const RATE_KEY_LENGTH = 24;
const RATE_WINDOW_IN_MILLISECONDS = 600_000;

export async function digestOf(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(HEXADECIMAL_BASE_NUMBER).padStart(BYTE_TEXT_LENGTH, '0'))
    .join('');
}

export async function hasAdministratorToken(
  environment: Environment,
  request: Request,
): Promise<boolean> {
  const sent = request.headers.get('authorization') ?? '';
  const token = environment.ADMIN_TOKEN ?? '';
  const [sentDigest, expectedDigest] = await Promise.all([
    digestOf(sent),
    digestOf(`Bearer ${token}`),
  ]);
  return token.length > 0 && sentDigest === expectedDigest;
}

export async function requireAdministrator(
  environment: Environment,
  request: Request,
): Promise<void> {
  if (!(await hasAdministratorToken(environment, request))) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
}

export async function requireRate(
  environment: Environment,
  request: Request,
  name: RateName,
  maximumCount: number,
): Promise<void> {
  const origin = request.headers.get('cf-connecting-ip') ?? UNKNOWN_ORIGIN;
  const windowNumber = Math.floor(Date.now() / RATE_WINDOW_IN_MILLISECONDS);
  const digest = await digestOf(`${name}|${origin}|${String(windowNumber)}`);
  const key = `${KeyPrefix.RATE}${digest.slice(0, RATE_KEY_LENGTH)}`;
  const count = numberOf(await environment.SUGESTOES.get(key));
  if (count >= maximumCount) {
    throw new RefusalError(HttpStatus.TOO_MANY_REQUESTS, copy.text.tooManySubmissions);
  }
  await environment.SUGESTOES.put(key, String(count + 1), { expirationTtl: 1200 });
}
