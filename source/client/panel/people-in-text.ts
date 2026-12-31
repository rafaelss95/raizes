import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { chipHtml } from '#source/client/panel/chips';
import { tellerPattern } from '#source/client/texts/teller-texts';

const SPECIAL_PATTERN = /[$()*+.?[\\\]^{|}]/gu;

export function textWithTellersHtml(text: string): string {
  const ids = tellerIds(text);
  if (ids.size === 0) {
    return escapedHtml(text);
  }
  const names = [...ids.keys()]
    .toSorted((one, other) => other.length - one.length)
    .map((name) => name.replaceAll(SPECIAL_PATTERN, String.raw`\$&`));
  const parts: string[] = [];
  let end = 0;
  for (const { 0: name, index } of text.matchAll(tellerPattern(names.join('|')))) {
    parts.push(escapedHtml(text.slice(end, index)), chipHtml(ids.get(name) ?? '', name));
    end = index + name.length;
  }
  return [parts, escapedHtml(text.slice(end))].flat().join('');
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
