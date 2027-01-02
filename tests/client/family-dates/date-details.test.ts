import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { dateDetails, lifeLength } from '#source/client/family-dates/date-details';
import { readFactDate } from '#source/client/family/fact-dates';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { ageAtText, dateDetailsTexts } from '#source/client/texts/date-sentences-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const SPOUSE_COUNT = 2;
const NOW = new Date('2026-03-04T10:00');

function ageBetweenDates(first: string, last: string): string | null {
  const [birth, date] = [first, last].map((text) => readFactDate(text));
  const length = date == null ? null : lifeLength(birth ?? null, date);
  return length == null ? null : ageAtText(length);
}

function toldDetails(key: string): string | null {
  const details = dateDetails(key, NOW);
  return details == null
    ? null
    : [
        details.sentence,
        details.lines.map(({ label, text }) => `${label}: ${text}`),
        details.sources,
        details.actions.map(({ personId }) => `open ${personId}`),
      ]
        .flat()
        .join('\n');
}

function showFamily(changes: Readonly<Record<string, Partial<Person>>>): void {
  const people = sceneFamily.people.map((person) => ({ ...person, ...changes[person.id] }));
  setFamily({ ...sceneFamily, people });
}

beforeEach(() => setViewer('child'));

test('tells a baptism to come with all that is known about it', () => {
  showFamily({
    father: {
      baptism: '05/03/1971, Vale/VL',
      birth: '05/02/1971',
      factSources: { [LifeFact.BAPTISM]: [sampleDocument.id, 'unknown'] },
      godparents: [{ name: 'Ana Moreira' }],
      isDeceased: true,
    },
  });
  const text = toldDetails('baptism-father');
  expect(text).toContain('Seu pai foi batizado em 5 de março de 1971.');
  expect(text).toContain('Faz 55 anos amanhã');
  expect(text).toContain('Vale/VL');
  expect(text).toContain('1 mês');
  expect(text).toContain('Ana Moreira');
  expect(text).toContain(dateDetailsTexts.parents);
  expect(text).toContain(sampleDocument.id);
  expect(text).toContain('open father');
});

test('leaves out of a date of today what its card already says', () => {
  const marriage = '04/03/1955, Vale/VL';
  const married = { birth: '01/01/1930', isDeceased: true, marriage };
  showFamily({ grandfather: married, grandmother: { ...married, birth: '' } });
  const text = toldDetails('marriage-grandfather-grandmother');
  expect(text).not.toContain('Vale/VL');
  expect(text).toContain('Gil, 25 anos');
  expect(text?.match(/^open /gmu)).toHaveLength(SPOUSE_COUNT);
});

test('tells the kinship that does not fit in the sentence', () => {
  setViewer('stepmother');
  showFamily({ companion: { shortBirth: 'n. 06/04/1970' } });
  const text = toldDetails('birthday-companion');
  expect(text).toContain(dateDetailsTexts.kinship);
  expect(text).toContain('Fabio Serra nasceu em 6 de abril de 1970.');
});

test('tells when who has a birthday today was born', () => {
  showFamily({ mother: { shortBirth: 'n. 04/03/1970' } });
  const text = toldDetails('birthday-mother');
  expect(text).toContain('Sua mãe nasceu em 4 de março de 1970.');
  expect(text).not.toContain(dateDetailsTexts.time);
});

test('tells a birthday without its year', () => {
  showFamily({ mother: { birth: '', shortBirth: 'n. 06/04' } });
  const text = toldDetails('birthday-mother');
  expect(text).toContain('Sua mãe faz aniversário em 6 de abril.');
  expect(text).toContain('Em 1 mês e 2 dias');
  expect(toldDetails('birthday-stranger')).toBeNull();
});

test('counts an age in years, months, or days, and never guesses it', () => {
  expect(ageBetweenDates('10/02/1900', '09/02/1931')).toBe('30 anos');
  expect(ageBetweenDates('10/12/1900', '12/02/1901')).toBe('2 meses');
  expect(ageBetweenDates('10/12/1900', '11/12/1900')).toBe('1 dia');
  expect(ageBetweenDates('10/12/1900', '09/12/1900')).toBeNull();
  expect(ageBetweenDates('1900', '09/12/1930')).toBeNull();
});
