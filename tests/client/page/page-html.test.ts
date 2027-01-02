import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { familyOrNull } from '#source/client/family/family-file';
import { pageHtml } from '#source/client/page/page-html';
import { MissingTextError } from '#source/errors/missing-text-error';
import { sampleFamily } from '#tests/support/sample-family';

const JSON_START = '<script>';
const JSON_END = '</script>';
const family: Family = { ...sampleFamily, description: 'The "Lago" & others' };

function filled(template: string, body = ''): string {
  return pageHtml(template, body, family);
}

test('puts the body in its place as it was drawn', () =>
  expect(filled('<body>{page.body}</body>', '<h1>{page.siteName}</h1>')).toBe(
    '<body><h1>{page.siteName}</h1></body>',
  ));

test('escapes a text only inside an attribute', () =>
  expect(filled('<p title={family.description}>{family.description}</p>')).toBe(
    '<p title="The &quot;Lago&quot; &amp; others">The "Lago" & others</p>',
  ));

test('stops at a text that does not exist', () =>
  expect(() => filled('{page.absent}')).toThrow(MissingTextError));

test('writes the family so that a script can read it back', () => {
  const html = filled(`${JSON_START}{family.data}${JSON_END}`);
  const json = html.slice(JSON_START.length, -JSON_END.length);
  expect(json).not.toContain('<');
  expect(familyOrNull(json)).toStrictEqual(family);
});
