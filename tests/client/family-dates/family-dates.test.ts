import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { datesHtml } from '#source/client/family-dates/dates-html';
import {
  chosenGroup,
  chosenKind,
  DateGroup,
  datesOf,
  DateTrust,
  everyDate,
  knownKinds,
  todayCount,
} from '#source/client/family-dates/family-dates';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  absenceText,
  datesCopy,
  memoryNoteText,
  onThisDayText,
  trustText,
} from '#source/client/texts/dates-texts';
import { familyWithPerson } from '#tests/support/scene-family';

const ancestors = chosenGroup(DateGroup.ANCESTORS);
const BAPTISM_YEAR = 1931;
const NOW = new Date('2026-03-04T10:00');
const spouses = ['grandfather', 'grandmother'];

function setAncestor(changes: Partial<Person>): void {
  setFamily(familyWithPerson('grandfather', { isDeceased: true, ...changes }));
}

beforeEach(() => {
  viewState.rootId = 'child';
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
  expect(datesHtml(NOW, ancestors)).not.toContain('data-part="memory"');
});

test('shows only the chosen kind, and all of them when it is pressed again', () => {
  const baptisms = chosenKind(everyDate, FactKind.BAPTISM);
  expect(datesOf(NOW, baptisms).birthdays).toStrictEqual([]);
  expect(datesOf(NOW, baptisms).memories.map(({ kind }) => kind)).toStrictEqual([FactKind.BAPTISM]);
  expect(chosenKind(baptisms, FactKind.BAPTISM)).toStrictEqual(ancestors);
  expect(chosenKind(baptisms, FactKind.DEATH).kind).toBe(FactKind.DEATH);
  expect(datesOf(NOW, chosenGroup(DateGroup.BIRTHDAYS)).memories).toStrictEqual([]);
});

test('writes the memories of today', () => {
  const html = datesHtml(NOW, ancestors);
  expect(html).toContain(onThisDayText(BAPTISM_YEAR));
  expect(html).toContain(datesCopy.inMemory);
  expect(html).toContain(trustText(DateTrust.TOLD));
  expect(html).not.toContain('data-part="figure"');
});

test('marks a date of today that no document proves', () => {
  setAncestor({ baptism: '04/03/1931, Vale/VL' });
  const html = datesHtml(NOW, ancestors);
  expect(html).toContain(trustText(DateTrust.PROBABLE));
  expect(html).toContain(memoryNoteText(FactKind.BAPTISM, BAPTISM_YEAR, 'Vale/VL'));
  expect(html).not.toContain(onThisDayText(BAPTISM_YEAR));
});

test('writes the next date once on a day without any', () => {
  const html = datesHtml(NOW, chosenKind(everyDate, FactKind.BIRTH));
  expect(html).toContain(absenceText(DateGroup.ANCESTORS, FactKind.BIRTH));
  expect(html).toContain(datesCopy.nextOne);
  expect(html.match(/data-go-to-person="grandfather"/gu)).toHaveLength(1);
});

test('writes a couple with both names', () => {
  setAncestor({ marriage: '10/05/1955', marriageProof: Proof.CERTIFICATE });
  const [wedding] = datesOf(NOW, chosenKind(everyDate, FactKind.MARRIAGE)).memories;
  expect(wedding?.people).toStrictEqual(spouses);
  expect(datesHtml(NOW, everyDate)).toContain('monogram couple');
});
