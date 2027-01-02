import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { familyOrNull } from '#source/client/family/family-file';
import { pageHtml } from '#source/client/page/page-html';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingTextError } from '#source/errors/missing-text-error';
import { sampleFamily } from '#tests/support/sample-family';

const JSON_START = '<script>';
const JSON_END = '</script>';
const family: Family = { ...sampleFamily, description: 'The "Lago" & others' };

function filled(template: string, markup: ReadonlyMap<string, string> = new Map()): string {
  return pageHtml(template, markup, family);
}

test('puts each piece of markup in its place before its texts', () => {
  const markup = new Map([['header', '<h1>{page.siteName}</h1>']]);
  expect(filled('{markup.header}{markup.absent}', markup)).toBe(
    `<h1>${pageCopy.siteName}</h1>{markup.absent}`,
  );
});

test('escapes a text only inside an attribute', () =>
  expect(filled('<p title={family.description}>{family.description}</p>')).toBe(
    '<p title="The &quot;Lago&quot; &amp; others">The "Lago" & others</p>',
  ));

test('gives an element of the page the attributes written for it', () =>
  expect(filled('<img data-page-alt="{family.description}" data-page-title="Lago" />')).toBe(
    '<img alt="The &quot;Lago&quot; &amp; others" title="Lago" />',
  ));

test('stops at a text that does not exist', () =>
  expect(() => filled('{page.absent}')).toThrow(MissingTextError));

test('writes the family so that a script can read it back', () => {
  const html = filled(`${JSON_START}{family.data}${JSON_END}`);
  const json = html.slice(JSON_START.length, -JSON_END.length);
  expect(json).not.toContain('<');
  expect(familyOrNull(json)).toStrictEqual(family);
});
