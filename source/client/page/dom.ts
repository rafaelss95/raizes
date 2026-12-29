import { MissingElementError } from '#source/errors/missing-element-error';

const HTML_CHARACTER_PATTERN = /["&'<>]/gu;
const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const PHONE_QUERY = '(max-width: 720px)';
const htmlCharacters = new Map([
  ['"', '&quot;'],
  ['&', '&amp;'],
  ["'", '&#39;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
]);

export function cssVariable(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function elementOf<T extends Element>(
  id: string,
  kind: abstract new (...parameters: never) => T,
): T {
  const element = document.querySelector(`#${CSS.escape(id)}`);
  if (!(element instanceof kind)) {
    throw new MissingElementError(id);
  }
  return element;
}

export function escapedHtml(text: string): string {
  return text.replaceAll(
    HTML_CHARACTER_PATTERN,
    (character) => htmlCharacters.get(character) ?? character,
  );
}

export function isMotionReduced(): boolean {
  return !matchMedia(MOTION_QUERY).matches;
}

export function isPhone(): boolean {
  return matchMedia(PHONE_QUERY).matches;
}
