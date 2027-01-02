import { screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof, Sex } from '#source/client/family/family-types';
import { cardCopy } from '#source/client/texts/card-texts';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { marriageListTexts } from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  chipIds,
  lineTexts,
  lineWith,
  showSheet,
} from '#tests/client/features/person-sheet/shown-sheet';
import { answered } from '#tests/client/windows/screen-page';
import { buttonNamed, buttonsNamed } from '#tests/client/windows/served-screen';
import { roleAs } from '#tests/support/access-role';
import { familyWith } from '#tests/support/linked-family';
import { companionOf, formerSpouseOf, spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';
import { twinFamily } from '#tests/support/twin-family';

const EXPECTED_AGE = 25;
const parents = new Set(['father', 'mother']);

beforeEach(() => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  setFamily(sampleFamily);
  setViewer(null);
  Object.assign(viewState, { rootId: 'child', selectedId: null });
});

function showChanged(id: string, changes: Partial<Person>): void {
  setFamily(familyWith({ [id]: changes }));
  showSheet(id);
}

function withBrother(person: Person): Person {
  return parents.has(person.id) ? { ...person, children: [...person.children, 'brother'] } : person;
}

test('shows a companion that only the other person names', () => {
  showSheet('companion');
  expect(lineWith(capitalized(kinshipCopy.companion.feminine))).toContain(
    panelCopy.partnershipNote,
  );
  expect(chipIds()).toContain('aunt');
});

test('writes the family of a person', () => {
  showChanged('father', {
    relationships: [formerSpouseOf('mother'), spouseOf('stepmother'), companionOf('aunt')],
  });
  expect(lineWith(panelCopy.father)).toBe(`${panelCopy.father}|Gil Lago Filho`);
  expect(lineWith('Filhos')).toBeUndefined();
  expect(lineWith(marriageListTexts.order(1))).toBeDefined();
  expect(lineTexts().join(' ')).toContain(capitalized(kinshipCopy.formerSpouse));
  expect(lineWith(marriageListTexts.union)).toContain(panelCopy.partnershipNote);
  expect(buttonNamed(panelCopy.viewAs('Beto'))).toBeVisible();
});

test('leaves out the button of the person the tree already starts from', () => {
  showSheet('child');
  expect(screen.queryByTestId('view-from-here')).not.toBeInTheDocument();
  expect(lineWith('Meio-irmão')).toBeDefined();
});

test('writes every other fact of a person', () => {
  const address = 'https://example.com/a?b&c';
  showChanged('mother', {
    baptism: 'Capela',
    details: [{ label: 'Ofício', text: 'Costura' }],
    isMotherUndisclosed: true,
    links: [{ address, title: 'Livro <1>' }],
    notes: ['Primeira', 'Segunda'],
    places: [{ label: 'Casa', place: 'Vila & Lago' }],
    sources: ['Caderno', 'Livro'],
  });
  expect(lineWith(panelCopy.mother)).toContain(panelCopy.undisclosedMother);
  expect(lineWith('Irmã')).toBeDefined();
  expect(lineTexts()).toContain('|Segunda');
  expect(lineWith('Ofício')).toBe('Ofício|Costura');
  expect(lineWith(panelCopy.places)).toBe(`${panelCopy.places}|Casa: Vila & Lago`);
  expect(screen.getByRole('link', { name: /Vila & Lago/u })).toHaveAttribute(
    'href',
    expect.stringContaining('query=Vila%20%26%20Lago'),
  );
  expect(screen.getByText('Livro <1>')).toHaveAttribute('href', address);
  expect(screen.getByText('Livro <1>')).toHaveTextContent('Ver fonte ↗');
  showSheet('aunt');
  expect(screen.queryByText(panelCopy.papers)).not.toBeInTheDocument();
});

test('tells what is unknown about a person', () => {
  showChanged('grandmother', { isDeceased: true });
  expect(lineWith(panelCopy.birth)).toContain(panelCopy.unknownDate);
  expect(lineWith(panelCopy.death)).toContain(panelCopy.unknownDate);
  expect(lineWith(panelCopy.father)).toContain(panelCopy.unidentifiedFather);
  expect(lineWith(panelCopy.mother)).toContain(panelCopy.unidentifiedMother);
});

test('says that no record tells the surname', () => {
  showChanged('grandmother', { name: 'Helena' });
  expect(screen.getByTestId('missing-surname')).toHaveTextContent(cardCopy.missingSurname);
  showChanged('grandmother', { name: 'Helena Lago' });
  expect(screen.queryByTestId('missing-surname')).not.toBeInTheDocument();
});

test('celebrates a birthday', () => {
  vi.setSystemTime('2026-03-02T12:00');
  showSheet('child');
  const age = new RegExp(panelCopy.ageToday(EXPECTED_AGE), 'u');
  expect(screen.getByText(age)).toBeVisible();
  showChanged('child', { shortBirth: 'n. 02/03' });
  expect(screen.getByText(new RegExp(panelCopy.birthdayToday, 'u'))).toBeVisible();
  vi.useRealTimers();
});

test('writes once a marriage that only a detail tells', () => {
  const text = 'Married in 1950';
  const details = [{ fact: LifeFact.MARRIAGE, label: 'Marriage', text }];
  showChanged('father', { details, marriage: 'Married in 1940' });
  expect(lineTexts().filter((line) => line.includes(text))).toHaveLength(1);
});

test('says that a sibling is only probable, from both sides', () => {
  const notes = ['O parentesco com Clara é provável. Só um relato.'];
  showChanged('aunt', { notes, siblingProof: Proof.PROBABLE });
  expect(lineTexts().join(' ')).toContain('Com Clara: provável');
  showSheet('mother');
  expect(lineTexts().join(' ')).toContain('Com Eva: provável');
});

test('offers the edit to who may edit, and the suggestion to the others', () => {
  showSheet('child');
  expect(buttonsNamed(panelCopy.edit)).toStrictEqual([]);
  expect(buttonNamed(panelCopy.suggest)).toBeVisible();
  setAccessRole(roleAs(AccessProfile.OWNER));
  showSheet('child');
  expect(buttonNamed(panelCopy.edit).nextElementSibling).toBe(buttonNamed(panelCopy.close));
  expect(buttonsNamed(panelCopy.suggest)).toStrictEqual([]);
});

test('tells a guest only the parents and the family of who is alive', () => {
  setFamily({ ...sampleFamily, isGuest: true });
  showSheet('child');
  const [father, mother] = lineTexts();
  expect(father).toBe(`${panelCopy.father}|${personOf('father').name}`);
  expect(mother).toBe(`${panelCopy.mother}|${personOf('mother').name}`);
  expect(lineWith(panelCopy.birth)).toBeUndefined();
  expect(buttonsNamed(panelCopy.suggest)).toStrictEqual([]);
});

test.each(['child', 'father', 'grandfather'])('explains every help mark of %s', async (id) => {
  showSheet(id);
  const helpButtons = buttonsNamed(/^Ajuda: /u);
  expect(helpButtons.length).toBeGreaterThan(0);
  for (const helpButton of helpButtons) {
    await answered(() => helpButton.click());
    expect(screen.getByRole('dialog')).not.toBeEmptyDOMElement();
    await answered(() => helpButton.click());
  }
});

test('links each twin to the other', () => {
  setFamily(twinFamily());
  showSheet('child');
  expect(lineWith('Gêmea de')).toBeDefined();
  showSheet('half');
  expect(lineWith('Gêmeo de')).toBeDefined();
});

test('tells a full sibling apart from a half sibling', () => {
  const brother = {
    ...personOf('child'),
    children: [],
    id: 'brother',
    name: 'Davi',
    sex: Sex.MALE,
  };
  const people = sampleFamily.people.map((person) => withBrother(person));
  setFamily({ ...sampleFamily, people: [...people, brother] });
  showSheet('child');
  expect(lineWith('Irmão')).toBe('Irmão|Davi');
  expect(lineWith('Meio-irmão')).toBeDefined();
});

test('uses two columns only for several short names', () => {
  showChanged('grandfather', {
    children: ['father', 'mother'],
    relationships: [spouseOf('grandmother')],
  });
  const columns = screen
    .getAllByTestId('person-chip')
    .map(({ parentElement, textContent }) => [textContent, parentElement?.dataset.columns]);
  expect(columns).toContainEqual(['Beto Lago', 'two']);
  expect(columns).toContainEqual([personOf('grandmother').name, 'one']);
});
