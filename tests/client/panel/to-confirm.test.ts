import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { plainHtml } from '#source/client/page/plain-html';
import { toConfirmLines, toConfirmOf } from '#source/client/panel/to-confirm';
import { GapStatus, toConfirmTexts } from '#source/client/texts/to-confirm-texts';
import { familyWith } from '#tests/support/linked-family';

const REASON = 'O papel pode ser de outra pessoa.';

function textsOf(id: string, changes: Partial<Person>): ReadonlyArray<string> {
  setFamily(familyWith({ [id]: changes }));
  return toConfirmOf(personOf(id)).map(({ kind, name, reason }) =>
    [kind, name, reason].filter((text) => text != null).join(': '),
  );
}

test('lists what is missing and what has no document', () => {
  expect(textsOf('grandfather', {})).toStrictEqual([
    'missing: Data do casamento',
    'unproven: Nascimento',
    'unproven: Óbito',
  ]);
  expect(textsOf('grandfather', { marriage: '1952' })).toContain(
    'missing: Data exata do casamento',
  );
});

test('has nothing left when each fact has its proof', () => {
  const proven = Proof.CERTIFICATE;
  const changes = {
    birthProof: proven,
    deathProof: proven,
    marriage: '03/04/1952',
    marriageProof: proven,
  };
  expect(textsOf('grandfather', changes)).toStrictEqual([]);
  expect(toConfirmLines(personOf('grandfather'))).toStrictEqual([]);
});

test('takes a dated baptism in the place of the birth', () =>
  expect(textsOf('half', { baptism: '03/04/1950' })).toStrictEqual([]));

test('asks only for the year when the birthday is known', () =>
  expect(textsOf('half', { birth: 'Aniversário em 12/05' })).toStrictEqual([
    'missing: Ano de nascimento',
  ]));

test('asks for the whole name of who has only one', () => {
  const born = { birthProof: Proof.CERTIFICATE, shortBirth: 'n. 02/03/2001' };
  expect(textsOf('half', { ...born, name: 'Caio' })).toStrictEqual(['missing: Nome completo']);
});

test('asks for the name before marriage only when the surname is of neither parent', () => {
  const born = { birthProof: Proof.CERTIFICATE };
  expect(textsOf('child', { ...born, name: 'Ana Pinho' })).toStrictEqual([
    'missing: Nome de solteira',
  ]);
  expect(textsOf('child', born)).toStrictEqual([]);
  const notes = ['Nome de solteira: Ana do Bosque Lago.'];
  expect(textsOf('child', { ...born, name: 'Ana Pinho', notes })).toStrictEqual([]);
  const parentageProof = Proof.ORIGINAL;
  expect(textsOf('child', { ...born, name: 'Ana Pinho', parentageProof })).toStrictEqual([]);
});

test('tells once why several facts are probable', () => {
  const places = [
    { fact: LifeFact.BIRTH, isProbable: true, label: 'Nascimento', place: 'Porto', reason: REASON },
    { fact: LifeFact.DEATH, isProbable: true, label: 'Óbito', place: 'Porto', reason: REASON },
  ];
  expect(textsOf('grandfather', { deathProof: Proof.PROBABLE, places })).toStrictEqual([
    'missing: Data do casamento',
    'unproven: Nascimento',
    `likely: Lugar do nascimento e óbito: ${REASON}`,
  ]);
});

test('names a probable date without a place, and a place outside the facts', () => {
  const places = [{ isProbable: true, label: 'Morava em', place: 'Porto' }];
  expect(textsOf('half', { places }).at(-1)).toBe('likely: Morava em Porto');
  expect(textsOf('grandfather', { deathProof: Proof.PROBABLE })).toContain('likely: Óbito');
});

test('tells at the side of each item what it lacks', () => {
  const { heading, statuses } = toConfirmTexts;
  setFamily(familyWith({}));
  const text = plainHtml(toConfirmLines(personOf('grandfather')).join(''));
  const unproven = statuses[GapStatus.UNPROVEN];
  const items = [
    `Data do casamento ${statuses[GapStatus.MISSING]}`,
    `Nascimento ${unproven}`,
    `Óbito ${unproven}`,
  ];
  expect(text).toBe([heading, ...items].join(' '));
});
