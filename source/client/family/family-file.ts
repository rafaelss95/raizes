import type { Family } from '#source/client/family/family-types';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';

export function familyOrNull(text: string): Family | null {
  const value = parsedJson(text);
  return isFamily(value) ? value : null;
}

function isFamily(value: unknown): value is Family {
  return isRecord(value) && Array.isArray(value.people) && Array.isArray(value.documents);
}
