import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { StoredAccess } from '#source/infrastructure/access-profile';
import type { SignedVisitor } from '#source/infrastructure/access-token';
import type { Environment, KeyValueStore } from '#source/infrastructure/cloudflare';
import { isGuestProfile } from '#source/infrastructure/access-profile';
import { guestSessionEnd } from '#source/infrastructure/guest-session';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { ONLINE_WINDOW_IN_MINUTES } from '#source/infrastructure/online-window';
import { lastingStore } from '#source/infrastructure/request-memory';
import { keepServerFailure } from '#source/infrastructure/site-failures';
import { ACCESS_PATH, KeyPrefix } from '#source/infrastructure/wire-format';

const MINUTE_IN_MILLISECONDS = 60_000;
const ONLINE_WINDOW_IN_MILLISECONDS = ONLINE_WINDOW_IN_MINUTES * MINUTE_IN_MILLISECONDS;
const WRITE_INTERVAL_IN_MILLISECONDS = 240_000;
const recentVisits = new WeakMap<KeyValueStore, Map<string, Visit>>();

export async function forgetVisit(environment: Environment, email: string): Promise<void> {
  recentVisits.get(lastingStore(environment.SUGESTOES))?.delete(email);
  await environment.SUGESTOES.delete(visitKey(email));
}

export async function presenceOf(
  environment: Environment,
  email: string,
  access: StoredAccess,
): Promise<Presence> {
  const visit = readVisit(await environment.SUGESTOES.get(visitKey(email)));
  if (visit == null) {
    return { isOnline: false, lastSeenAt: null, sessionEndsAt: null };
  }
  const now = Date.now();
  const end = access.hasEnded ? now : sessionEnd(visit, access);
  return {
    isOnline: end > now && now - visit.seenAt < ONLINE_WINDOW_IN_MILLISECONDS,
    lastSeenAt: new Date(visit.seenAt).toISOString(),
    sessionEndsAt: end > now ? new Date(end).toISOString() : null,
  };
}

export async function recordVisit(
  environment: Environment,
  { email, endsAt, signedInAt }: SignedVisitor,
): Promise<void> {
  const visits = visitsIn(lastingStore(environment.SUGESTOES));
  const visit = { endsAt, seenAt: Date.now(), signedInAt };
  const recent = visits.get(email);
  if (recent != null && isCovered(visit, recent)) {
    return;
  }
  visits.set(email, visit);
  try {
    const key = visitKey(email);
    const stored = readVisit(await environment.SUGESTOES.get(key));
    if (stored != null && isCovered(visit, stored)) {
      visits.set(email, stored);
      return;
    }
    await environment.SUGESTOES.put(key, JSON.stringify(visit));
  } catch (error) {
    visits.delete(email);
    await keepServerFailure(environment, error, ACCESS_PATH);
  }
}

function isCovered(visit: Visit, saved: Visit): boolean {
  return (
    visit.seenAt - saved.seenAt < WRITE_INTERVAL_IN_MILLISECONDS &&
    visit.signedInAt - saved.signedInAt < WRITE_INTERVAL_IN_MILLISECONDS
  );
}

function readVisit(text: string | null): Visit | null {
  const entry = parsedJson(text);
  const endsAt = valueAt(entry, 'endsAt');
  const seenAt = valueAt(entry, 'seenAt');
  const signedInAt = valueAt(entry, 'signedInAt');
  return typeof endsAt === 'number' && typeof seenAt === 'number' && typeof signedInAt === 'number'
    ? { endsAt, seenAt, signedInAt }
    : null;
}

function sessionEnd({ endsAt, signedInAt }: Visit, access: StoredAccess): number {
  if (!isGuestProfile(access.profile)) {
    return endsAt;
  }
  const inviteEnd = instantOrNull(access.expiresAt)?.getTime() ?? endsAt;
  return Math.min(endsAt, inviteEnd, guestSessionEnd(signedInAt));
}

function visitKey(email: string): string {
  return `${KeyPrefix.ACCESS_VISIT}${email}`;
}

function visitsIn(store: KeyValueStore): Map<string, Visit> {
  const visits = recentVisits.get(store) ?? new Map<string, Visit>();
  recentVisits.set(store, visits);
  return visits;
}

export type Presence = {
  isOnline: boolean;
  lastSeenAt: string | null;
  sessionEndsAt: string | null;
};

type Visit = { endsAt: number; seenAt: number; signedInAt: number };
