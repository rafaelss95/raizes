import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { lifeLength } from '#source/client/family-dates/date-details';
import { dateDetailsHtml } from '#source/client/family-dates/date-details-html';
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
  const html = dateDetailsHtml('baptism-father', NOW);
  expect(html).toContain('Seu pai foi batizado em 5 de março de 1971.');
  expect(html).toContain('Faz 55 anos amanhã');
  expect(html).toContain('Vale/VL');
  expect(html).toContain('1 mês');
  expect(html).toContain('Ana Moreira');
  expect(html).toContain(dateDetailsTexts.parents);
  expect(html).toContain(`data-document="${sampleDocument.id}"`);
  expect(html).toContain('data-go-to-person="father"');
});

test('leaves out of a date of today what its card already says', () => {
  const marriage = '04/03/1955, Vale/VL';
  const married = { birth: '01/01/1930', isDeceased: true, marriage };
  showFamily({ grandfather: married, grandmother: { ...married, birth: '' } });
  const html = dateDetailsHtml('marriage-grandfather-grandmother', NOW);
  expect(html).not.toContain('Vale/VL');
  expect(html).toContain('Gil, 25 anos');
  expect(html?.match(/data-go-to-person/gu)).toHaveLength(SPOUSE_COUNT);
});

test('tells the kinship that does not fit in the sentence', () => {
  setViewer('stepmother');
  showFamily({ companion: { shortBirth: 'n. 06/04/1970' } });
  const html = dateDetailsHtml('birthday-companion', NOW);
  expect(html).toContain(dateDetailsTexts.kinship);
  expect(html).toContain('Fabio Serra nasceu em 6 de abril de 1970.');
});

test('tells when who has a birthday today was born', () => {
  showFamily({ mother: { shortBirth: 'n. 04/03/1970' } });
  const html = dateDetailsHtml('birthday-mother', NOW);
  expect(html).toContain('Sua mãe nasceu em 4 de março de 1970.');
  expect(html).not.toContain(dateDetailsTexts.time);
});

test('tells a birthday without its year', () => {
  showFamily({ mother: { birth: '', shortBirth: 'n. 06/04' } });
  const html = dateDetailsHtml('birthday-mother', NOW);
  expect(html).toContain('Sua mãe faz aniversário em 6 de abril.');
  expect(html).toContain('Em 1 mês e 2 dias');
  expect(dateDetailsHtml('birthday-stranger', NOW)).toBeNull();
});

test('counts an age in years, months, or days, and never guesses it', () => {
  expect(ageBetweenDates('10/02/1900', '09/02/1931')).toBe('30 anos');
  expect(ageBetweenDates('10/12/1900', '12/02/1901')).toBe('2 meses');
  expect(ageBetweenDates('10/12/1900', '11/12/1900')).toBe('1 dia');
  expect(ageBetweenDates('10/12/1900', '09/12/1900')).toBeNull();
  expect(ageBetweenDates('1900', '09/12/1930')).toBeNull();
});
