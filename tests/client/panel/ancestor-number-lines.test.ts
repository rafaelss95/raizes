import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { FEWEST_MEETING_LINES } from '#source/client/family/ancestor-numbers';
import { setFamily } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { ancestorNumberLines } from '#source/client/panel/ancestor-number-lines';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { familyOfCousins } from '#tests/support/shared-ancestors';

const NUMBER_BY_MOTHER = 12;
const people = new Map<string, Partial<Person>>([
  ['child', { name: 'Ana Lago', proof: Proof.CERTIFICATE }],
  ['elder', { sex: Sex.MALE }],
  ['elder-wife', { sex: Sex.FEMALE }],
  ['first-brother', { name: 'Beto Lago' }],
  ['second-brother', { name: 'Caio Lago', parentageProof: Proof.PROBABLE }],
]);

function linesOf(id: string): string {
  return ancestorNumberLines(id).join('');
}

function setCousins(changes: ReadonlyMap<string, Partial<Person>>): void {
  const family = familyOfCousins();
  const changed = family.people.map((person) => Object.assign(person, changes.get(person.id)));
  setFamily({ ...family, people: changed });
}

beforeEach(() => {
  setCousins(people);
  setViewer('child');
  viewState.rootId = 'child';
});

test('tells only the number, with a help button, and leaves out who is not an ancestor', () => {
  expect(linesOf('father')).toContain('>2</b>');
  expect(linesOf('father')).toContain('data-tooltip="number"');
  expect(linesOf('father')).not.toContain(ancestorNumberTexts.linesHeading);
  expect(linesOf('third-brother')).toBe('');
});

test('lists every line to a repeated ancestor, with the probable one', () => {
  const html = linesOf('elder');
  expect(html).toContain('Seu antepassado por 2 linhas');
  expect(html).toContain(`>${ancestorNumberTexts.number(NUMBER_BY_MOTHER)}<`);
  expect(html).toContain(`>${ancestorNumberTexts.badge(FEWEST_MEETING_LINES)}<`);
  expect(html).toContain('data-tooltip="lines"');
  expect(html).toContain('Ana, Ana, Beto, Ana<');
  expect(html.indexOf(ancestorNumberTexts.probableLine)).toBeGreaterThan(html.indexOf('Caio'));
  expect(html.match(/passa por/gu)).toStrictEqual(['passa por']);
  expect(linesOf('elder-wife')).toContain('Sua antepassada por 2 linhas');
});

test('names the person of the tree when it is not the viewer', () => {
  setViewer('mother');
  expect(linesOf('elder')).toContain('Antepassado de Ana por 2 linhas');
});

test('folds the lines after the third one', () => {
  const both = { father: 'first-brother', mother: 'second-brother' };
  setCousins(
    new Map([
      ['father', both],
      ['mother', both],
    ]),
  );
  expect(linesOf('elder')).toContain(panelCopy.seeMore(1));
  expect(linesOf('elder')).toContain('4 linhas');
});
