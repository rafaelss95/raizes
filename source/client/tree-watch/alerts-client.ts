import type { ShownAlert } from '#source/client/tree-watch/alert-types';
import { callApi, jsonOptions, listAt } from '#source/client/app/api-client';
import { foundAlertOrNull } from '#source/client/tree-watch/read-alert';
import { valueAt } from '#source/infrastructure/json-values';
import { TREE_ALERTS_PATH } from '#source/infrastructure/wire-format';

export function loadTreeAlerts(): Promise<LoadedAlerts> {
  return alertsFrom(TREE_ALERTS_PATH);
}

export function saveSettledAlert(id: string, isSettled: boolean): Promise<LoadedAlerts> {
  return alertsFrom(`${TREE_ALERTS_PATH}/${id}`, jsonOptions('PATCH', { isSettled }));
}

async function alertsFrom(path: string, options: RequestInit = {}): Promise<LoadedAlerts> {
  const { body, failure } = await callApi(path, options);
  return failure == null
    ? { alerts: listAt(body, 'alerts').flatMap((entry) => shownAlerts(entry)), failure }
    : { alerts: null, failure };
}

function shownAlerts(entry: unknown): ReadonlyArray<ShownAlert> {
  const alert = foundAlertOrNull(entry);
  return alert == null ? [] : [{ ...alert, isSettled: valueAt(entry, 'isSettled') === true }];
}

type FailedAlerts = { alerts: null; failure: string };

export type LoadedAlerts = FailedAlerts | ReadAlerts;

type ReadAlerts = { alerts: ReadonlyArray<ShownAlert>; failure: null };
