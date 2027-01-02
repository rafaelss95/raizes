import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { chipHtml } from '#source/client/panel/chips';
import { tellerPattern } from '#source/client/texts/teller-texts';

const SPECIAL_PATTERN = /[$()*+.?[\\\]^{|}]/gu;

export function textWithTellers(text: string): ReadonlyArray<TextPart> {
  const ids = tellerIds(text);
  if (ids.size === 0) {
    return [{ personId: null, text }];
  }
  const names = [...ids.keys()]
    .toSorted((one, other) => other.length - one.length)
    .map((name) => name.replaceAll(SPECIAL_PATTERN, String.raw`\$&`));
  const parts: TextPart[] = [];
  let end = 0;
  for (const { 0: name, index } of text.matchAll(tellerPattern(names.join('|')))) {
    parts.push(
      { personId: null, text: text.slice(end, index) },
      { personId: ids.get(name) ?? null, text: name },
    );
    end = index + name.length;
  }
  return [parts, { personId: null, text: text.slice(end) }]
    .flat()
    .filter((part) => part.text.length > 0);
}

export function textWithTellersHtml(text: string): string {
  return textWithTellers(text)
    .map((part) =>
      part.personId == null ? escapedHtml(part.text) : chipHtml(part.personId, part.text),
    )
    .join('');
}

function tellerIds(text: string): ReadonlyMap<string, string> {
  const named = family().people.filter(({ name }) => name.length > 0 && text.includes(name));
  const ids = new Map(named.map(({ id, name }) => [name, id]));
  for (const { id, name } of named) {
    if (ids.get(name) === id) {
      continue;
    }
    ids.delete(name);
  }
  return ids;
}

export type TextPart = { personId: string | null; text: string };
