import type {
  AccessVerifier,
  JsonWebKeyWithIdentifier,
  KeyFetcher,
  SignedVisitor,
} from '#source/infrastructure/access-token';
import type { Environment } from '#source/infrastructure/cloudflare';
import { AccessKeysError } from '#source/errors/access-keys-error';
import { accessVerifier } from '#source/infrastructure/access-token';
import { normalizedEmail } from '#source/infrastructure/email';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';

const ACCESS_HEADER = 'cf-access-jwt-assertion';
const DEVELOPMENT_MODE = 'development';
const KEY_FETCH_TIMEOUT_IN_MILLISECONDS = 5000;
const localHosts = new Set(['127.0.0.1', 'localhost']);
const verifiers = new Map<string, AccessVerifier>();

export function isAccessConfigured(environment: Environment): boolean {
  return (
    environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE ||
    ((environment.ACCESS_AUDIENCE ?? '').length > 0 &&
      (environment.ACCESS_TEAM_DOMAIN ?? '').length > 0)
  );
}

export function keyFetcher(fetcher: typeof fetch): KeyFetcher {
  return async (url) => {
    const response = await fetcher(url, {
      signal: AbortSignal.timeout(KEY_FETCH_TIMEOUT_IN_MILLISECONDS),
    });
    if (!response.ok) {
      throw new AccessKeysError(`The Access keys answered ${String(response.status)}`);
    }
    const keys = valueAt(parsedJson(await response.text()), 'keys');
    if (!Array.isArray(keys)) {
      throw new AccessKeysError('The Access keys came without a key list');
    }
    return keys.filter((key: unknown) => isIdentifiedKey(key));
  };
}

export async function signedVisitor(
  environment: Environment,
  request: Request,
): Promise<SignedVisitor | null> {
  if (environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE) {
    return localHosts.has(new URL(request.url).hostname)
      ? visitorOf(environment.DEVELOPMENT_EMAIL ?? '', Date.now())
      : null;
  }
  const token = request.headers.get(ACCESS_HEADER);
  if (token == null || !isAccessConfigured(environment)) {
    return null;
  }
  const visitor = await verifierFor(environment)(token);
  return visitor == null ? null : visitorOf(visitor.email, visitor.signedInAt);
}

function isIdentifiedKey(key: unknown): key is JsonWebKeyWithIdentifier {
  return typeof valueAt(key, 'kid') === 'string';
}

function verifierFor(environment: Environment): AccessVerifier {
  const settings = {
    audience: environment.ACCESS_AUDIENCE ?? '',
    teamDomain: environment.ACCESS_TEAM_DOMAIN ?? '',
  };
  const key = `${settings.audience} ${settings.teamDomain}`;
  const known = verifiers.get(key);
  if (known != null) {
    return known;
  }
  const built = accessVerifier(
    settings,
    keyFetcher((url, options) => fetch(url, options)),
    () => Date.now(),
  );
  verifiers.set(key, built);
  return built;
}

function visitorOf(text: string, signedInAt: number): SignedVisitor | null {
  const email = normalizedEmail(text);
  return email == null ? null : { email, signedInAt };
}
