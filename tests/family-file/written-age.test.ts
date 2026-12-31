import { expect, test } from 'vitest';
import { yearsOfAge } from '#source/family-file/written-age';

test('reads an age in digits or in old words', () => {
  const ages = ['87 anos', 'cerca de 38 anos', 'quarenta e cenco annos', 'Dezoito annos'];
  expect(ages.map((age) => String(yearsOfAge(age)))).toStrictEqual(['87', '38', '45', '18']);
});

test('reads no years in the age of a baby or in an unknown word', () => {
  expect(['8 mezes', 'um mez', '30 dias', 'maior', ''].map((age) => yearsOfAge(age))).toStrictEqual(
    [null, null, null, null, null],
  );
});
