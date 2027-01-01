import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { kinNoteHtml } from '#source/client/kinship-window/kin-note';
import { plainHtml } from '#source/client/page/plain-html';
import { familyOfCousins } from '#tests/support/shared-ancestors';

function noteOf(
  firstId: string,
  secondId: string,
  changes: Readonly<Record<string, Partial<Person>>> = {},
): string {
  const family = familyOfCousins();
  const people = family.people.map((person) => ({
    ...person,
    name: person.id,
    parentageProof: Proof.CERTIFICATE,
    ...changes[person.id],
  }));
  setFamily({ ...family, people });
  return plainHtml(kinNoteHtml(firstId, secondId) ?? '');
}

test('tells of whom both descend', () => {
  expect(noteOf('father', 'mother')).toContain('Os dois são netos d');
  expect(noteOf('father', 'mother')).toContain('elder e elder-wife, ou seja, primos.');
});

test('speaks of the past and of a probable link', () => {
  const html = noteOf('mother', 'father', {
    father: { isDeceased: true },
    mother: { parentageProof: Proof.PROBABLE },
  });
  expect(html).toContain('Provavelmente os dois eram netos d');
});

test('names each descent when the couple is not of one generation', () => {
  const html = noteOf('first-brother', 'father', {
    child: { mother: 'first-brother' },
    father: { father: 'second-brother', mother: 'second-wife', sex: Sex.MALE },
    'first-brother': { sex: Sex.FEMALE },
  });
  expect(html).toContain('First-brother é filha e father é neto d');
  expect(html).toContain(', ou seja, os dois são tia e sobrinho.');
});

test('says nothing of a couple who are not relatives', () =>
  expect(noteOf('first-brother', 'first-brother')).toBe(''));
