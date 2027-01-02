import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const client = new URL('../../source/client/', import.meta.url);

function ruleOf(file: string, ...names: ReadonlyArray<string>): string {
  const selector = names.map((name) => `.${name}`).join(' ');
  const css = readFileSync(new URL(file, client), 'utf8');
  const start = css.startsWith(`${selector} {`) ? 0 : css.indexOf(`\n${selector} {`);
  return start === -1 ? '' : css.slice(start, css.indexOf('\n}', start));
}

test('rests the window of accesses on the bottom of a phone, as wide as the screen', () => {
  const file = 'design-system/settings.css';
  const [, boxOnPhone = ''] = ruleOf(file, "settings-box:not([data-look='question'])").split(
    '@media (--phone)',
  );
  expect(boxOnPhone).toContain('--settings-width: 100%;');
  expect(ruleOf(file, "settings-window:not([data-look='question'])")).toContain(
    '--settings-place: end;',
  );
});

test('paints the levels of the progress with the colors of the cards', () => {
  expect(ruleOf('styles/progress.css', 'proof-very-probable')).toContain('var(--accent)');
  expect(ruleOf('styles/progress.css', 'proof-probable')).toContain('var(--text-soft)');
});

test('keeps the spaces between the years of a card', () =>
  expect(ruleOf('styles/canopy.css', 'years')).toContain('white-space: pre;'));

test('keeps the pin of a place beside its name when the line breaks', () =>
  expect(ruleOf('styles/panel.css', 'fact-place', 'place-pin')).toContain('position: absolute;'));

test('lets the count of a tab go below its name when both do not fit', () =>
  expect(ruleOf('styles/suggestions.css', 'suggestion-tab')).toContain('flex-wrap: wrap;'));

test.each([
  ['styles/controls.css', 'button,\n.button-icon'],
  ['styles/filters.css', 'filters-button'],
])('lets a hidden button of %s leave the screen', (file, name) => {
  const rule = ruleOf(file, name);
  expect(rule).toContain('align-items:');
  expect(rule).not.toContain('display:');
});
