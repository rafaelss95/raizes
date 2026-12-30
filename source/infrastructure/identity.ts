import type {
  AccessVerifier,
  JsonWebKeyWithIdentifier,
  KeyFetcher,
  SignedVisitor,
} from '#source/infrastructure/access-token';
import type { Environment } from '#source/infrastructure/cloudflare';
import { AccessKeysError } from '#source/errors/access-keys-error';
import { accessVerifier, instantFrom } from '#source/infrastructure/access-token';
import { normalizedEmail } from '#source/infrastructure/email';
import { logFailure } from '#source/infrastructure/failure-log';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';

const ACCESS_HEADER = 'cf-access-jwt-assertion';
const DEVELOPMENT_MODE = 'development';
const DEVELOPMENT_SESSION_IN_MILLISECONDS = 86_400_000;
const KEY_FETCH_TIMEOUT_IN_MILLISECONDS = 5000;
const knownSignIns = new Map<string, KnownSignIn>();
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

export async function lastSignIn(
  environment: Environment,
  request: Request,
  { email, signedInAt }: SignedVisitor,
): Promise<number> {
  const token = request.headers.get(ACCESS_HEADER);
  if (token == null || environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE) {
    return signedInAt;
  }
  const known = knownSignIns.get(email);
  if (known?.token === token) {
    return known.signedInAt;
  }
  const instant = await identityInstant(environment, token);
  if (instant === 0) {
    return signedInAt;
  }
  const first = Math.min(signedInAt, instant);
  knownSignIns.set(email, { signedInAt: first, token });
  return first;
}

export async function signedVisitor(
  environment: Environment,
  request: Request,
): Promise<SignedVisitor | null> {
  if (environment.AUTHENTICATION_MODE === DEVELOPMENT_MODE) {
    return localHosts.has(new URL(request.url).hostname)
      ? developmentVisitor(environment.DEVELOPMENT_EMAIL ?? '')
      : null;
  }
  const token = request.headers.get(ACCESS_HEADER);
  if (token == null || !isAccessConfigured(environment)) {
    return null;
  }
  const visitor = await verifierFor(environment)(token);
  const email = normalizedEmail(visitor?.email ?? '');
  return visitor == null || email == null ? null : { ...visitor, email };
}

function developmentVisitor(text: string): SignedVisitor | null {
  const email = normalizedEmail(text);
  const signedInAt = Date.now();
  const endsAt = signedInAt + DEVELOPMENT_SESSION_IN_MILLISECONDS;
  return email == null ? null : { email, endsAt, signedInAt };
}

async function identityInstant(environment: Environment, token: string): Promise<number> {
  try {
    const address = `${environment.ACCESS_TEAM_DOMAIN ?? ''}/cdn-cgi/access/get-identity`;
    const response = await fetch(address, {
      headers: { cookie: `CF_Authorization=${token}` },
      signal: AbortSignal.timeout(KEY_FETCH_TIMEOUT_IN_MILLISECONDS),
    });
    const identity = parsedJson(await response.text());
    return response.ok ? instantFrom(valueAt(identity, 'iat')) : 0;
  } catch (error) {
    logFailure(error);
    return 0;
  }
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

type KnownSignIn = { signedInAt: number; token: string };
