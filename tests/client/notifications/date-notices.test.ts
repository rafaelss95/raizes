import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import type { DateNotice } from '#source/client/notifications/date-notices';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { nameWithSurname } from '#source/client/family/names';
import { dateNotices } from '#source/client/notifications/date-notices';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  anniversaryText,
  birthdayText,
  dateNoticesTexts,
  deathText,
  memoryText,
} from '#source/client/texts/date-notices-texts';
import { coupleText } from '#source/client/texts/dates-texts';
import { sampleFamily } from '#tests/support/sample-family';

const BIRTH_YEARS = 100;
const DEATH_YEARS = 10;
const ID_PATTERN = /^[\w-]{1,60}$/u;
const MARRIAGE_YEARS = 80;
const NOW = new Date('2030-02-01T15:00:00Z');
const NEXT_DAY = new Date('2030-02-02T03:00:00Z');

function showFamily(changes: Readonly<Record<string, Partial<Person>>> = {}): void {
  const people = sampleFamily.people.map((person) => ({ ...person, ...changes[person.id] }));
  setFamily({ ...sampleFamily, people });
}

function titles(now = NOW): ReadonlyArray<string> {
  return dateNotices(now).map(({ title }) => title);
}

function only(): DateNotice | undefined {
  return dateNotices(NOW).at(0);
}

beforeEach(() => {
  setViewer('child');
  showFamily();
});

test('tells a round birth of an ancestor with the kinship of the reader, only on the day', () => {
  expect(only()).toMatchObject({
    detail: 'Gil Lago Filho. Data provável.',
    people: ['grandfather'],
    title: anniversaryText(BIRTH_YEARS, 'seu avô', FactKind.BIRTH),
  });
  expect(titles(NEXT_DAY)).toStrictEqual([]);
  expect(titles(new Date('2031-02-01T15:00:00Z'))).toStrictEqual([]);
});

test('leaves out the doubt about a proven date', () => {
  showFamily({ grandfather: { birth: '01/02/1930', birthProof: Proof.CERTIFICATE } });
  expect(only()?.detail).toBe('Gil Lago Filho.');
});

test('remembers a death with respect, after one year and in round years', () => {
  const death = { deathProof: Proof.CERTIFICATE, shortBirth: '', shortDeath: '01/02/2020' };
  showFamily({ grandfather: death });
  expect(only()).toMatchObject({
    detail: `${anniversaryText(DEATH_YEARS, 'seu avô', FactKind.DEATH)}.`,
    title: memoryText('Gil Lago Filho'),
  });
  showFamily({ grandfather: { ...death, shortDeath: '01/02/2029' } });
  expect(only()?.detail).toContain('1 ano');
  showFamily({ grandfather: { ...death, shortDeath: '01/02/2028' } });
  expect(titles()).toStrictEqual([]);
  setViewer(null);
  showFamily({ grandfather: death });
  expect(only()?.detail).toBe(`${deathText(DEATH_YEARS)}.`);
});

test('names who has a longer kinship', () => {
  setViewer('stepmother');
  showFamily({ companion: { shortBirth: 'n. 01/02/1970' } });
  const [birthday] = dateNotices(NOW);
  expect(birthday?.title).toBe(birthdayText('Fabio Serra'));
  expect(birthday?.detail).toContain('Faz 60 anos.');
});

test('tells every birthday of the living, and wishes the reader a happy one', () => {
  showFamily({
    aunt: { shortBirth: 'n. 01/02/1971' },
    child: { shortBirth: 'n. 01/02/2001' },
    grandfather: { shortBirth: '' },
    mother: { shortBirth: 'n. 01/02' },
  });
  const texts = dateNotices(NOW).map(({ detail, title }) => [title, detail]);
  expect(texts).toStrictEqual([
    [dateNoticesTexts.ownBirthday, dateNoticesTexts.ownBirthdayDetail],
    [birthdayText('Clara do Bosque'), 'Sua mãe.'],
    [birthdayText('Eva do Bosque'), 'Sua tia faz 59 anos.'],
  ]);
});

test('tells a marriage only when both have died, and never a baptism', () => {
  const marriage = { baptism: '01/02/1930', marriage: '01/02/1950', shortBirth: '' };
  showFamily({ grandfather: marriage });
  expect(titles()).toStrictEqual([]);
  showFamily({ grandfather: marriage, grandmother: { isDeceased: true } });
  expect(titles()).toHaveLength(1);
  const names = coupleText(nameWithSurname('grandfather'), nameWithSurname('grandmother'));
  expect(only()?.title).toBe(anniversaryText(MARRIAGE_YEARS, names, FactKind.MARRIAGE));
  expect(only()?.detail).toBe('Seu avô e sua avó. Data provável.');
  setViewer(null);
  expect(only()?.detail).toBe('Data provável.');
});

test('keeps the id of a notice within what the server accepts', () => {
  const id = `added-${crypto.randomUUID()}`;
  const [person = personOf('child')] = sampleFamily.people;
  setFamily({ ...sampleFamily, people: [{ ...person, id, shortBirth: 'n. 01/02/2000' }] });
  expect(only()?.id).toMatch(ID_PATTERN);
});
