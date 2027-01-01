import { isRecord } from '#source/infrastructure/json-values';

const INDENT = 2;

export function sortedJson(value: unknown): string {
  return `${JSON.stringify(value, sortedKeys, INDENT)}\n`;
}

function sortedKeys(_key: string, value: unknown): unknown {
  return isRecord(value) && !Array.isArray(value)
    ? Object.fromEntries(
        Object.keys(value)
          .toSorted()
          .map((key) => [key, value[key]]),
      )
    : value;
}
