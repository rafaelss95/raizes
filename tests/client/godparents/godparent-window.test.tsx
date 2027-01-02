import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import {
  DocumentFactKind,
  DocumentRole,
  MaritalStatus,
} from '#source/client/family/document-record';
import { personOf, setFamily } from '#source/client/family/family-store';
import { startGodparent } from '#source/client/godparents/godparent-window';
import { godparentWindowTexts } from '#source/client/texts/godparent-window-texts';
import { maritalStatusText, recordedFactsTexts } from '#source/client/texts/recorded-facts-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { familyWith } from '#tests/support/linked-family';
import { citedPerson } from '#tests/support/recorded-document';
import { sampleRecord } from '#tests/support/sample-document';

const openDocument = vi.fn<(id: string) => void>();
const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();
const godfather = { of: 'baptized', role: DocumentRole.GODFATHER };
const people = {
  aunt: { baptism: '05/06/1894, Porto', godparents: [{ name: 'Ruy de Souza' }] },
  child: {
    baptism: '01/01/1893, Porto',
    godparents: [{ name: 'Rui de Sousa', note: 'Neighbor.' }, { personId: 'father' }],
  },
} satisfies Record<string, Partial<Person>>;
const recordOfAunt = sampleRecord({
  ownerIds: ['aunt'],
  record: {
    facts: [],
    people: [
      citedPerson('baptized', { name: 'Eva', role: DocumentRole.BAPTIZED }),
      citedPerson('godfather', { ...godfather, name: 'Rui Sousa' }),
    ],
  },
});

function bodyText(): string {
  return screen.getByRole('dialog').textContent;
}

function familyOf(
  documents: ReadonlyArray<FamilyDocument>,
  changes: Readonly<Record<string, Partial<Person>>> = people,
): Family {
  return { ...familyWith(changes), documents };
}

async function openGodparent(name: string, childId: string): Promise<void> {
  await settled(() => pageAction('openGodparent')(name, childId));
}

async function press(name: string): Promise<void> {
  await settled(() => screen.getByRole('button', { name: new RegExp(`^${name}`, 'u') }).click());
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  openDocument.mockClear();
  openPerson.mockClear();
  await settled(startGodparent);
  registerPageActions({ openDocument, openPerson, selectPerson });
});

afterEach(() => settled(() => closeWindow(WindowName.GODPARENT)));

test('lists every baptism with the same name, the oldest first', async () => {
  setFamily(familyOf([]));
  await openGodparent('Ruy de Souza', 'aunt');
  expect(openWindows().get(WindowName.GODPARENT)).toBe('rui-sousa');
  const text = bodyText();
  expect(text).toContain(godparentWindowTexts.count(Object.keys(people).length));
  expect(text).toContain(godparentWindowTexts.caution);
  expect(text).toContain('Rui de Sousa. Neighbor.');
  expect(text.indexOf('01/01/1893')).toBeLessThan(text.indexOf('05/06/1894'));
  expect(text).toContain(godparentWindowTexts.documentMissing);
});

test('says nothing about namesakes when the name appears once', async () => {
  setFamily(familyOf([], { child: people.child }));
  await openGodparent('Rui de Sousa', 'child');
  expect(bodyText()).toContain(godparentWindowTexts.count(1));
  expect(bodyText()).not.toContain(godparentWindowTexts.caution);
});

test('tells a guest that no document is open to them', async () => {
  setFamily({ ...familyOf([]), isGuest: true });
  await openGodparent('Rui de Sousa', 'child');
  expect(bodyText()).toContain(godparentWindowTexts.documentClosed);
  expect(bodyText()).not.toContain(godparentWindowTexts.documentMissing);
});

test('opens the godchild and the document of the baptism', async () => {
  const told = sampleRecord({ id: 'told', ownerIds: ['child'], title: 'Told' });
  const owned = sampleRecord({ id: 'owned', ownerIds: ['aunt'], title: 'Owned' });
  const child = { ...people.child, factSources: { baptism: ['told'] } };
  setFamily(familyOf([told, owned], { ...people, child }));
  await openGodparent('Rui de Sousa', 'child');
  await press('Told');
  expect(openDocument).toHaveBeenCalledWith('told');
  await press('Owned');
  expect(openDocument).toHaveBeenCalledWith('owned');
  await press(personOf('aunt').name);
  expect(openPerson).toHaveBeenCalledWith('aunt');
  expect(openWindows().has(WindowName.GODPARENT)).toBe(false);
});

test('finds a godchild who is only in the record of a document', async () => {
  const baptized = citedPerson('baptized', { name: 'Nico', role: DocumentRole.BAPTIZED });
  const facts = [
    {
      date: '07/08/1895',
      kind: DocumentFactKind.BAPTISM,
      of: 'baptized',
      place: { name: 'Villa' },
      places: [],
    },
  ];
  const cited = [
    baptized,
    citedPerson('parent', { name: 'Lia', of: 'baptized', role: DocumentRole.MOTHER }),
    citedPerson('godfather', {
      ...godfather,
      maritalStatus: MaritalStatus.MARRIED,
      name: 'Ruy Souza',
    }),
    citedPerson('matched', { ...godfather, match: { personId: 'father' }, name: 'Rui Sousa' }),
    citedPerson('loose', { name: 'Rui Sousa', role: DocumentRole.GODFATHER }),
  ];
  setFamily(familyOf([sampleRecord({ record: { facts, people: cited } })]));
  await openGodparent('Rui de Sousa', 'child');
  const text = bodyText();
  expect(text).toContain(godparentWindowTexts.count(Object.keys(people).length + 1));
  expect(text).toContain('07/08/1895, Villa');
  expect(text).toContain(recordedFactsTexts.parents(['Lia'], null));
  expect(text).toContain(`Ruy Souza. ${maritalStatusText(MaritalStatus.MARRIED, false)}`);
});

test('counts a baptism once when the person and the record both tell it', async () => {
  setFamily(familyOf([recordOfAunt]));
  await openGodparent('Rui de Sousa', 'child');
  expect(bodyText()).toContain(godparentWindowTexts.count(Object.keys(people).length));
});

test('names the owner of a record who has no godparents written', async () => {
  setFamily(familyOf([recordOfAunt], { child: people.child }));
  await openGodparent('Rui de Sousa', 'child');
  expect(bodyText()).toContain('Eva do Bosque');
});

test('stays closed for a name that no baptism has', async () => {
  setFamily(familyOf([]));
  await settled(() => showWindow(WindowName.GODPARENT, 'nobody'));
  expect(openWindows().has(WindowName.GODPARENT)).toBe(false);
  await settled(() => showWindow(WindowName.GODPARENT, 'rui-sousa'));
  expect(openWindows().has(WindowName.GODPARENT)).toBe(true);
  await settled(() => closeWindow(WindowName.GODPARENT));
  expect(openWindows().has(WindowName.GODPARENT)).toBe(false);
});
