import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { familyOrNull } from '#source/client/family/family-file';
import { Proof } from '#source/client/family/family-types';
import { pageHtml } from '#source/client/page/page-html';
import { pageCopy } from '#source/client/texts/page-texts';
import { MissingTextError } from '#source/errors/missing-text-error';
import { sampleFamily } from '#tests/support/sample-family';

const JSON_START = '<script>';
const JSON_END = '</script>';
const family: Family = {
  ...sampleFamily,
  description: 'The "Lago" & others',
  hypotheses: [
    { badge: 'A', bodyHtml: '<p>Body</p>', branch: 'Lago', id: 'one', isClue: true, title: 'One' },
    { badge: 'B', bodyHtml: '', branch: 'Bosque', id: 'two', isClue: false, title: 'Second' },
  ],
  sourceGroups: [
    { items: [{ detail: '1901', text: 'Book' }, { text: 'Letter' }], title: 'Papers' },
  ],
  sourceLinks: [
    { address: 'https://example.test/?a=1&b=2', id: 'link', site: 'Site', title: 'A <b> title' },
  ],
};

function filled(template: string, markup: ReadonlyMap<string, string> = new Map()): string {
  return pageHtml(template, markup, family);
}

test('puts each piece of markup in its place before its texts', () => {
  const markup = new Map([['header', '<h1>{page.siteName}</h1>']]);
  expect(filled('{markup.header}{markup.absent}', markup)).toBe(
    `<h1>${pageCopy.siteName}</h1>{markup.absent}`,
  );
});

test('escapes a text only inside an attribute', () => {
  expect(filled('<p title={family.description}>{family.description}</p>')).toBe(
    '<p title="The &quot;Lago&quot; &amp; others">The "Lago" & others</p>',
  );
});

test('gives an element of the page the attributes written for it', () => {
  expect(filled('<img data-page-alt="{family.description}" data-page-title="Lago" />')).toBe(
    '<img alt="The &quot;Lago&quot; &amp; others" title="Lago" />',
  );
});

test.each([
  { isInUse: 'false', proof: Proof.FAMILY },
  { isInUse: 'true', proof: Proof.INDEXED },
])('tells whether anyone has the proof $proof as an indexed record', ({ isInUse, proof }) => {
  const people = sampleFamily.people.map((person) =>
    Object.assign(structuredClone(person), { proof }),
  );
  const html = pageHtml('<p data-in-use={family.hasIndexedPeople}></p>', new Map(), {
    ...family,
    people,
  });
  expect(html).toBe(`<p data-in-use="${isInUse}"></p>`);
});

test('stops at a text that does not exist', () => {
  expect(() => filled('{page.absent}')).toThrow(MissingTextError);
});

test('writes the family so that a script can read it back', () => {
  const html = filled(`${JSON_START}{family.data}${JSON_END}`);
  const json = html.slice(JSON_START.length, -JSON_END.length);
  expect(json).not.toContain('<');
  expect(familyOrNull(json)).toStrictEqual(family);
});

test('lists the branches by name and each side in its own place', () => {
  const options = filled('{family.branchOptions}');
  expect(options.indexOf('data-branch="bosque"')).toBeLessThan(
    options.indexOf('data-branch="lago"'),
  );
  expect(filled('{family.fatherBranches}|{family.motherBranches}')).toBe('Lago|Bosque');
  expect(filled('{family.branchTooltips}')).toContain('<b>Lago:</b> Beto side');
});

test('tells a clue from what is still to check', () => {
  const [clue = '', check = ''] = filled('{family.hypotheses}').split('Second');
  expect(clue).toContain('badge warning');
  expect(clue).toContain('<p>Body</p>');
  expect(check).not.toContain('badge warning');
});

test('writes the sources with their details and links', () => {
  expect(filled('{family.sourceGroups}')).toBe(
    '<h3>Papers</h3><ul><li>Book<small>1901</small></li><li>Letter</li></ul>',
  );
  const link = filled('{family.sourceLinks}');
  expect(link).toContain('href="https://example.test/?a=1&amp;b=2"');
  expect(link).toContain('A &lt;b&gt; title');
});
