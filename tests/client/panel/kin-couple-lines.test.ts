import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { kinCoupleLines } from '#source/client/panel/kin-couple-lines';
import { familyOfCousins } from '#tests/support/shared-ancestors';

function lineOf(id: string, changes: Readonly<Record<string, Partial<Person>>>): string {
  const family = familyOfCousins();
  const people = family.people.map((person) => ({
    ...person,
    name: person.id,
    parentageProof: Proof.CERTIFICATE,
    ...changes[person.id],
  }));
  setFamily({ ...family, people });
  return kinCoupleLines(id).join('');
}

test('tells that the two are cousins and links the grandparents', () => {
  const html = lineOf('father', {});
  expect(html).toContain('father e mother são primos: os dois são netos de');
  expect(html).toContain('data-go-to="elder"');
  expect(html).toContain('data-go-to="elder-wife"');
});

test('speaks of the past and of a probable link', () => {
  const html = lineOf('mother', {
    father: { isDeceased: true },
    mother: { parentageProof: Proof.PROBABLE },
  });
  expect(html).toContain('mother e father provavelmente eram primos: os dois eram netos de');
});

test('names each descent when the couple is not of one generation', () => {
  const html = lineOf('first-brother', {
    child: { mother: 'first-brother' },
    father: { father: 'second-brother', mother: 'second-wife', sex: Sex.MALE },
    'first-brother': { sex: Sex.FEMALE },
  });
  expect(html).toContain('são tia e sobrinho: first-brother, filha, e father, neto de');
});

test('says nothing of a couple who are not relatives', () => {
  expect(lineOf('first-brother', {})).toBe('');
});
