import { expect, test } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { namesToSearch } from '#source/client/questions/spellings';
import { questionFamily } from '#tests/support/question-family';

test('tries the short name and the old spellings of each name', () => {
  setFamily(questionFamily({ name: 'José da Rosa', registry: 'Joze Roza (o velho)' }));
  const names = namesToSearch(personOf('grandfather'));
  expect(names).toStrictEqual(expect.arrayContaining(['José da Rosa', 'Joze Roza', 'José Rosa']));
  expect(names).toContain('Jose da Rosa');
  expect(names).toContain('Joze da Roza');
  expect(new Set(names).size).toBe(names.length);
});

test('keeps a single name whole', () => {
  setFamily(questionFamily({ name: 'Rui' }));
  expect(namesToSearch(personOf('grandfather'))).toStrictEqual(['Rui']);
});
