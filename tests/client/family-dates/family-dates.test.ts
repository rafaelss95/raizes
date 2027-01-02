import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import {
  chosenGroup,
  chosenKinds,
  DateGroup,
  datesOf,
  DateTrust,
  knownKinds,
  todayCount,
} from '#source/client/family-dates/family-dates';
import { shownDates } from '#source/client/family-dates/shown-dates';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { datesCopy } from '#source/client/texts/dates-texts';
import { familyWithPerson } from '#tests/support/scene-family';

const ancestors = chosenGroup(DateGroup.ANCESTORS);
const NOW = new Date('2026-03-04T10:00');
const spouses = ['grandfather', 'grandmother'];

function setAncestor(changes: Partial<Person>): void {
  setFamily(familyWithPerson('grandfather', { isDeceased: true, ...changes }));
}

beforeEach(() => {
  viewState.rootId = 'child';
  setViewer('child');
  setAncestor({
    baptism: '04/03/1931, Vale/VL',
    baptismProof: Proof.ORIGINAL,
    birth: '10/02/1931 (informado por Ana)',
    death: '04/03/1990, Vale/VL',
    deathProof: Proof.CERTIFICATE,
  });
});

test('counts the proven dates of today and leaves the deaths out', () => {
  expect(todayCount(NOW)).toBe(1);
  setAncestor({ baptism: '04/03/1931', baptismProof: Proof.INDEXED });
  expect(todayCount(NOW)).toBe(0);
});

test('tells what each date rests on', () => {
  const trusts = datesOf(NOW, ancestors).memories.map(({ kind, trust }) => [kind, trust]);
  expect(Object.fromEntries(trusts)).toStrictEqual({
    [FactKind.BAPTISM]: DateTrust.PROVEN,
    [FactKind.BIRTH]: DateTrust.TOLD,
    [FactKind.DEATH]: DateTrust.PROVEN,
  });
});

test('leaves out a date without its day', () => {
  setAncestor({
    baptism: 'Março/1931',
    birth: '1931',
    death: '1990',
    shortBirth: 'n. ~1931',
    shortDeath: '1990',
  });
  expect(knownKinds(NOW).size).toBe(0);
  expect(shownDates(NOW, ancestors).memories).toStrictEqual([]);
});

test('shows only the chosen kinds, and all of them without a choice', () => {
  const baptisms = chosenKinds([FactKind.BAPTISM]);
  expect(datesOf(NOW, baptisms).birthdays).toStrictEqual([]);
  expect(datesOf(NOW, baptisms).memories.map(({ kind }) => kind)).toStrictEqual([FactKind.BAPTISM]);
  expect(chosenKinds(null)).toStrictEqual(ancestors);
  expect(datesOf(NOW, chosenGroup(DateGroup.BIRTHDAYS)).memories).toStrictEqual([]);
});

test('writes the memories of today', () => {
  const { birthdays, memories } = shownDates(NOW, ancestors);
  const texts = memories.flatMap(({ detail, lead, title }) => [lead, title, detail]).join('\n');
  expect(texts).toContain('Seu avô foi batizado neste dia, há 95 anos');
  expect(texts).toContain('4 de março de 1931, em Vale/VL');
  expect(texts).toContain(datesCopy.inMemory);
  expect(birthdays).toStrictEqual([]);
});

test('marks a date of today that no document proves', () => {
  setAncestor({ baptism: '04/03/1931, Vale/VL' });
  expect(shownDates(NOW, ancestors).memories.map(({ trust }) => trust)).toStrictEqual([
    DateTrust.PROBABLE,
  ]);
});

test('takes the next date out of the months on a day without any', () => {
  const { isQuiet, months, next } = shownDates(NOW, chosenKinds([FactKind.BIRTH]));
  expect(isQuiet).toBe(true);
  expect(next?.personId).toBe('grandfather');
  expect(months).toStrictEqual([]);
});

test('names the couple of a wedding', () => {
  setAncestor({ marriage: '10/05/1955', marriageProof: Proof.CERTIFICATE });
  const [wedding] = datesOf(NOW, chosenKinds([FactKind.MARRIAGE])).memories;
  expect(wedding?.people).toStrictEqual(spouses);
});
