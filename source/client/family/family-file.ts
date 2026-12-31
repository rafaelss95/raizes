import type { Family } from '#source/client/family/family-types';
import { textWithNames } from '#source/client/family/person-tokens';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';

export function familyOrNull(text: string): Family | null {
  const written = parsedJson(text);
  if (!isFamily(written)) {
    return null;
  }
  const named = parsedJson(textWithNames(text, written));
  return isFamily(named) ? named : null;
}

function isFamily(value: unknown): value is Family {
  return isRecord(value) && Array.isArray(value.people) && Array.isArray(value.documents);
}
