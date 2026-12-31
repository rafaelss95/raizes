import { valueAt } from '#source/infrastructure/json-values';

const MAXIMUM_PLACE_COUNT = 3;
const UNKNOWN_NAME = 'Error';
const NAME_PATTERN = /^(?:[A-Z][A-Za-z]{1,34})?Error$/u;
const PLACE_PATTERN = /[\w-]{1,40}\.js:\d{1,7}:\d{1,7}/gu;
const knownMessages = [
  /^Assignment to constant variable/u,
  /^Can't find variable: [\w$]{1,40}/u,
  /^Cannot (?:read|set) properties of (?:null|undefined)/u,
  /^Importing a module script failed/u,
  /^Invalid (?:array length|string length|time value)/u,
  /^KV [A-Z]{3,6} failed: \d{3}/u,
  /^Maximum call stack size exceeded/u,
  /^Out of memory/u,
  /^The quota has been exceeded/u,
  /^Too many subrequests/u,
  /^(?:null|undefined) is not an object/u,
  /^[\w$.]{1,40} is not (?:a constructor|a function|defined|iterable)/u,
] as const;

export function failureMessage(text: string): string | null {
  for (const pattern of knownMessages) {
    const [known] = pattern.exec(text) ?? [];
    if (known != null) {
      return known;
    }
  }
  return null;
}

export function failureName(value: unknown): string {
  return typeof value === 'string' && NAME_PATTERN.test(value) ? value : UNKNOWN_NAME;
}

export function failurePlaces(stack: string): ReadonlyArray<string> {
  return [...stack.matchAll(PLACE_PATTERN)].slice(0, MAXIMUM_PLACE_COUNT).map(([place]) => place);
}

export function failureWords(failure: unknown): FailureWords {
  return {
    message: failureMessage(textAt(failure, 'message')) ?? '',
    name: failureName(valueAt(failure, 'name')),
    places: failurePlaces(textAt(failure, 'stack')),
  };
}

function textAt(value: unknown, key: string): string {
  const text = valueAt(value, key);
  return typeof text === 'string' ? text : '';
}

export type FailureWords = { message: string; name: string; places: ReadonlyArray<string> };
