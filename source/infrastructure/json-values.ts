import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';

const FIRST_PRINTABLE_CODE_POINT = 32;
const keptControlCharacters = new Set<string>(['\t', '\n', '\r']);

export function cleanText(value: unknown, maximumLength: number): string {
  let text = '';
  for (const character of textOrNull(value) ?? '') {
    if (isControlCharacter(character)) {
      continue;
    }
    text += character;
  }
  return text.trim().slice(0, maximumLength);
}

export function cleanTextAt(value: unknown, key: string, maximumLength: number): string {
  return cleanText(valueAt(value, key), maximumLength);
}

export function decodedText(text: string | null): string | null {
  try {
    return decodeURIComponent(text ?? '');
  } catch {
    return null;
  }
}

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value != null;
}

export function listIn(value: unknown): ReadonlyArray<unknown> {
  return Array.isArray(value) ? (value as ReadonlyArray<unknown>) : [];
}

export function numberOf(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  return typeof value === 'string' ? (numberOrNull(value.trim()) ?? 0) : 0;
}

export function parsedJson(text: string | null): unknown {
  try {
    return text == null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

export function valueAt(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : null;
}

function isControlCharacter(character: string): boolean {
  const codePoint = character.codePointAt(0) ?? FIRST_PRINTABLE_CODE_POINT;
  return codePoint < FIRST_PRINTABLE_CODE_POINT && !keptControlCharacters.has(character);
}

export function textsOf(list: unknown): ReadonlyArray<string> {
  return (Array.isArray(list) ? (list as ReadonlyArray<unknown>) : []).filter(
    (text) => typeof text === 'string',
  );
}

function textOrNull(value: unknown): string | null {
  if (typeof value === 'string') {
    return value;
  }
  return typeof value === 'number' || typeof value === 'boolean' ? String(value) : null;
}

export type JsonRecord = Readonly<Record<string, unknown>>;
