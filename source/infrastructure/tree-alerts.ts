import type { Family } from '#source/client/family/family-types';
import type { FoundAlert, ShownAlert } from '#source/client/tree-watch/alert-types';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import { listAt, textAt } from '#source/client/app/api-client';
import { familyOrNull } from '#source/client/family/family-file';
import { livingPeople } from '#source/client/guest/private-texts';
import { alertTitle } from '#source/client/texts/tree-watch-texts';
import { changedFamily } from '#source/client/tree-changes/changed-family';
import { foundAlertOrNull } from '#source/client/tree-watch/read-alert';
import { treeAlerts } from '#source/client/tree-watch/tree-alerts';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { digestOf } from '#source/infrastructure/access';
import { builtText, TREE_WATCH_FILE } from '#source/infrastructure/access-rules';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { activeTreeChanges } from '#source/infrastructure/stored-tree-changes';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const DAY_IN_MILLISECONDS = 86_400_000;
const FOUND_ALERTS_KEY = 'tree-alerts';
const YEAR_LENGTH = 4;

export async function checkTree(environment: Environment): Promise<ReadonlyArray<FoundAlert>> {
  const [text, entries, stored] = await Promise.all([
    builtText(environment, TREE_WATCH_FILE),
    activeTreeChanges(environment),
    storedAlerts(environment),
  ]);
  const now = new Date();
  const foundAt = now.toISOString();
  const changeIds = entries.map(({ id }) => id).join(' ');
  const version = await digestOf([foundAt.slice(0, YEAR_LENGTH), changeIds, text].join('\n'));
  if (version === stored.version) {
    return stored.alerts;
  }
  const built = familyOrNull(text ?? '');
  if (built == null) {
    throw new UnreadableFamilyError();
  }
  const today = Math.floor(now.getTime() / DAY_IN_MILLISECONDS);
  const alerts = foundAlerts(changedFamily(built, entries), today, {
    foundAt,
    known: stored.alerts,
  });
  await environment.SUGESTOES.put(FOUND_ALERTS_KEY, JSON.stringify({ alerts, version }));
  return alerts;
}

export async function listTreeAlerts(
  environment: Environment,
  administrator: Administrator,
): Promise<Response> {
  const [alerts, settledIds] = await Promise.all([
    checkTree(environment),
    settledAlertIds(environment),
  ]);
  return successResponse({ alerts: shownAlerts(alerts, settledIds, administrator) });
}

export async function openTreeAlerts(environment: Environment): Promise<ReadonlyArray<FoundAlert>> {
  const [{ alerts }, settledIds] = await Promise.all([
    storedAlerts(environment),
    settledAlertIds(environment),
  ]);
  return alerts.filter(({ id }) => !settledIds.has(id));
}

export function reachesAlert(
  { reaches }: Administrator,
  { personIds, sides }: FoundAlert,
): boolean {
  const subjectIds = sides.map(({ subject }) => subject.id);
  return [personIds, subjectIds].flat().every((id) => reaches(id));
}

export async function settleTreeAlert(
  environment: Environment,
  request: Request,
  id: string,
  administrator: Administrator,
): Promise<Response> {
  const isSettled = valueAt(await sentBody(request), 'isSettled');
  if (typeof isSettled !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const { alerts } = await storedAlerts(environment);
  const settled = alerts.find((alert) => alert.id === id);
  if (settled == null || !reachesAlert(administrator, settled)) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.treeAlertNotFound);
  }
  const settledIds = new Set(await settledAlertIds(environment));
  const key = `${KeyPrefix.SETTLED_TREE_ALERT}${id}`;
  if (isSettled) {
    const { email } = administrator;
    settledIds.add(id);
    await environment.SUGESTOES.put(
      key,
      JSON.stringify({ email, settledAt: new Date().toISOString() }),
    );
  } else {
    settledIds.delete(id);
    await environment.SUGESTOES.delete(key);
  }
  return successResponse({ alerts: shownAlerts(alerts, settledIds, administrator) });
}

function foundAlerts(
  family: Family,
  today: number,
  { foundAt, known }: KnownAlerts,
): ReadonlyArray<FoundAlert> {
  const { people } = family;
  const livingIds = new Set(livingPeople(people).map(({ id }) => id));
  const names = new Map(people.map(({ id, name }) => [id, name]));
  const moments = new Map(known.map((alert) => [alert.id, alert.foundAt]));
  return treeAlerts(family, today).map((alert) => {
    const { id, personIds, sides } = alert;
    return {
      foundAt: moments.get(id) ?? foundAt,
      hasLivingPerson: personIds.some((personId) => livingIds.has(personId)),
      id,
      personIds,
      sides,
      title: alertTitle(alert, names),
    };
  });
}

async function settledAlertIds(environment: Environment): Promise<ReadonlySet<string>> {
  const keys = await storedKeys(environment, KeyPrefix.SETTLED_TREE_ALERT);
  return new Set(keys.map(({ name }) => name.slice(KeyPrefix.SETTLED_TREE_ALERT.length)));
}

function shownAlerts(
  alerts: ReadonlyArray<FoundAlert>,
  settledIds: ReadonlySet<string>,
  administrator: Administrator,
): ReadonlyArray<ShownAlert> {
  return alerts
    .flatMap((alert) =>
      reachesAlert(administrator, alert) ? [{ ...alert, isSettled: settledIds.has(alert.id) }] : [],
    )
    .toSorted((one, other) => other.foundAt.localeCompare(one.foundAt));
}

async function storedAlerts(environment: Environment): Promise<StoredAlerts> {
  const stored = parsedJson(await environment.SUGESTOES.get(FOUND_ALERTS_KEY));
  return {
    alerts: listAt(stored, 'alerts').flatMap((entry) => foundAlertOrNull(entry) ?? []),
    version: textAt(stored, 'version'),
  };
}

type KnownAlerts = { foundAt: string; known: ReadonlyArray<FoundAlert> };

type StoredAlerts = { alerts: ReadonlyArray<FoundAlert>; version: string };
