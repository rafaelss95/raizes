import { screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { FEWEST_MEETING_LINES } from '#source/client/family/ancestor-numbers';
import { setFamily } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { pressAndWait } from '#tests/client/windows/served-screen';
import { familyOfCousins } from '#tests/support/shared-ancestors';

const NUMBER_BY_MOTHER = 12;
const { heading, linesHeading } = ancestorNumberTexts;
const people = new Map<string, Partial<Person>>([
  ['child', { name: 'Ana Lago', proof: Proof.CERTIFICATE }],
  ['elder', { sex: Sex.MALE }],
  ['elder-wife', { sex: Sex.FEMALE }],
  ['first-brother', { name: 'Beto Lago' }],
  ['second-brother', { name: 'Caio Lago', parentageProof: Proof.PROBABLE }],
]);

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

test('tells only the number, and leaves out who is not an ancestor', () => {
  showSheet('father');
  expect(lineWith(heading)).toBe(`${heading}?|2`);
  expect(lineWith(linesHeading)).toBeUndefined();
  showSheet('third-brother');
  expect(lineWith(heading)).toBeUndefined();
});

test.each([
  [heading, pageCopy.numberHelp],
  [linesHeading, pageCopy.linesHelp],
])('explains the line %s beside its name', async (label, help) => {
  showSheet('elder');
  await pressAndWait(panelCopy.helpWith(label));
  expect(screen.getByRole('dialog')).toHaveTextContent(help);
});

test('lists every line to a repeated ancestor, with the probable one', () => {
  showSheet('elder');
  const text = String(lineWith(linesHeading));
  expect(text).toContain('Seu antepassado por 2 linhas');
  expect(text).toContain(ancestorNumberTexts.number(NUMBER_BY_MOTHER));
  expect(text).toContain(ancestorNumberTexts.badge(FEWEST_MEETING_LINES));
  expect(text).toContain('Ana, Ana, Beto, Ana');
  expect(text.indexOf(ancestorNumberTexts.probableLine)).toBeGreaterThan(text.indexOf('Caio'));
  expect(text.match(/passa por/gu)).toStrictEqual(['passa por']);
  showSheet('elder-wife');
  expect(lineWith(linesHeading)).toContain('Sua antepassada por 2 linhas');
});

test('names the person of the tree when it is not the viewer', () => {
  setViewer('mother');
  showSheet('elder');
  expect(lineWith(linesHeading)).toContain('Antepassado de Ana por 2 linhas');
});

test('folds the lines after the third one', () => {
  const both = { father: 'first-brother', mother: 'second-brother' };
  setCousins(
    new Map([
      ['father', both],
      ['mother', both],
    ]),
  );
  showSheet('elder');
  expect(lineWith(linesHeading)).toContain('4 linhas');
  const fold = screen.getByTestId('more-fold');
  expect(fold).toHaveTextContent(panelCopy.seeMore(1));
  expect(fold).not.toHaveAttribute('open');
});
