import type { Environment } from '#source/infrastructure/cloudflare';
import type { Permissions } from '#source/infrastructure/profile-permissions';
import { cleanText, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { permissionsOrNull } from '#source/infrastructure/profile-permissions';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

export enum AccessAction {
  ADDED = 'added',
  BRANCHES = 'branches',
  LINKED = 'linked',
  PERMISSIONS = 'permissions',
  PROFILE = 'profile',
  REMOVED = 'removed',
}

const CHANGE_LENGTH = 1024;
const FIELD_LENGTH = 254;
const SHOWN_COUNT = 100;
const accessActions = Object.values(AccessAction);

export async function accessLog(environment: Environment): Promise<ReadonlyArray<AccessChange>> {
  const keys = await storedKeys(environment, KeyPrefix.ACCESS_LOG);
  const changes = keys.slice(-SHOWN_COUNT).toReversed();
  return changes.flatMap(({ metadata }) => {
    const text = cleanText(valueAt(metadata, 'change'), CHANGE_LENGTH);
    return accessChangeOrNull(parsedJson(text)) ?? [];
  });
}

export function accessChangeOrNull(value: unknown): AccessChange | null {
  const action = accessActions.find((each) => each === valueAt(value, 'action'));
  return action == null
    ? null
    : {
        action,
        after: permissionsOrNull(valueAt(value, 'after')),
        before: permissionsOrNull(valueAt(value, 'before')),
        by: cleanText(valueAt(value, 'by'), FIELD_LENGTH),
        createdAt: cleanText(valueAt(value, 'createdAt'), FIELD_LENGTH),
        email: cleanText(valueAt(value, 'email'), FIELD_LENGTH),
        value: cleanText(valueAt(value, 'value'), FIELD_LENGTH),
      };
}

export async function recordAccessChange(
  environment: Environment,
  change: NewAccessChange,
): Promise<void> {
  const createdAt = new Date().toISOString();
  await environment.SUGESTOES.put(
    `${KeyPrefix.ACCESS_LOG}${createdAt}:${crypto.randomUUID()}`,
    '',
    { metadata: { change: JSON.stringify({ ...change, createdAt }) } },
  );
}

export type AccessChange = {
  action: AccessAction;
  after: Permissions | null;
  before: Permissions | null;
  by: string;
  createdAt: string;
  email: string;
  value: string;
};

type ChangeDetails = { after?: Permissions; before?: Permissions; email?: string };

type ChangeSource = { action: AccessAction; by: string; value: string };

export type NewAccessChange = ChangeDetails & ChangeSource;
