import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import type { DateNotice } from '#source/client/notifications/date-notices';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { dateNotices } from '#source/client/notifications/date-notices';
import { dateNoticesTexts } from '#source/client/texts/date-notices-texts';
import { sampleFamily } from '#tests/support/sample-family';

const ID_PATTERN = /^[\w-]{1,60}$/u;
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
    detail: 'Gil Lago Filho. 1º de fevereiro de 1930. Data provável.',
    people: ['grandfather'],
    title: 'Seu avô nasceu neste dia, há 100 anos',
  });
  expect(titles(NEXT_DAY)).toStrictEqual([]);
  expect(titles(new Date('2031-02-01T15:00:00Z'))).toStrictEqual([]);
});

test('leaves out the doubt about a proven date', () => {
  showFamily({ grandfather: { birth: '01/02/1930', birthProof: Proof.CERTIFICATE } });
  expect(only()?.detail).toBe('Gil Lago Filho. 1º de fevereiro de 1930.');
});

test('remembers a death with respect, after one year and in round years', () => {
  const death = { deathProof: Proof.CERTIFICATE, shortBirth: '', shortDeath: '01/02/2020' };
  showFamily({ grandfather: death });
  expect(only()).toMatchObject({
    detail: 'Em memória de Gil Lago Filho. 1º de fevereiro de 2020.',
    title: 'Seu avô faleceu neste dia, há 10 anos',
  });
  showFamily({ grandfather: { ...death, shortDeath: '01/02/2029' } });
  expect(only()?.title).toContain('há 1 ano');
  showFamily({ grandfather: { ...death, shortDeath: '01/02/2028' } });
  expect(titles()).toStrictEqual([]);
  setViewer(null);
  showFamily({ grandfather: death });
  expect(only()?.title).toBe('Gil Lago Filho faleceu neste dia, há 10 anos');
});

test('names who has a longer kinship', () => {
  setViewer('stepmother');
  showFamily({ companion: { shortBirth: 'n. 01/02/1970' } });
  const [birthday] = dateNotices(NOW);
  expect(birthday?.title).toBe('Fabio Serra faz 60 anos hoje');
  expect(birthday?.detail).toMatch(/^Fabio Serra\. .+\.$/u);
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
    ['Hoje é aniversário da sua mãe', 'Clara do Bosque.'],
    ['Sua tia faz 59 anos hoje', 'Eva do Bosque.'],
  ]);
});

test('tells a marriage only when both have died, and never a baptism', () => {
  const marriage = { baptism: '01/02/1930', marriage: '01/02/1950', shortBirth: '' };
  showFamily({ grandfather: marriage });
  expect(titles()).toStrictEqual([]);
  showFamily({ grandfather: marriage, grandmother: { isDeceased: true } });
  expect(titles()).toHaveLength(1);
  expect(only()?.title).toBe('Seus avós se casaram neste dia, há 80 anos');
  expect(only()?.detail).toContain('1º de fevereiro de 1950. Data provável.');
  setViewer(null);
  expect(only()?.title).toMatch(/^Gil .+ se casaram neste dia, há 80 anos$/u);
});

test('keeps the id of a notice within what the server accepts', () => {
  const id = `added-${crypto.randomUUID()}`;
  const [person = personOf('child')] = sampleFamily.people;
  setFamily({ ...sampleFamily, people: [{ ...person, id, shortBirth: 'n. 01/02/2000' }] });
  expect(only()?.id).toMatch(ID_PATTERN);
});
