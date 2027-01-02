import { expect, test } from 'vitest';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { lifeLimits } from '#source/client/questions/life-limits';
import { questionFor } from '#source/client/questions/questions';
import { RecordKind } from '#source/client/questions/record-kinds';
import { questionFamily } from '#tests/support/question-family';
import { sampleDocument } from '#tests/support/scene-family';

const WEDDING_BIRTH_YEAR = 1890;
const BIRTH_YEAR = 1888;
const OTHER_DEATH_YEAR = 1965;
const WIDOWHOOD_YEAR = 1920;
const untold = { aliveIn: null, birthYears: [], deadBy: null };

function show(changes: Partial<Person>, documents: ReadonlyArray<FamilyDocument> = []): void {
  setFamily({ ...questionFamily({ birth: '', ...changes }), documents });
}

function documentWith(year: string, cited: object): FamilyDocument {
  const person = { id: '1', match: { personId: 'grandfather' }, name: 'Gil Lago', ...cited };
  const record = { facts: [{ date: `10/02/${year}`, kind: 'marriage' }], people: [person] };
  return Object.assign(structuredClone(sampleDocument), { record, year });
}

test.each([
  ['Morreu antes de 06/02/1959, como diz um edital.', { deadBy: 1959 }],
  ['Já era falecido em 1962, quando a filha casou.', { deadBy: 1962 }],
  ['Já tinha falecido em março de 1940.', { deadBy: 1940 }],
  ['Estava vivo em 01/06/1896: foi padrinho.', { aliveIn: 1896 }],
  ['Em 1930 ainda morava em Porto/SP.', { aliveIn: 1930 }],
  ['Morreu depois de 1930.', { aliveIn: 1930 }],
  ['Ainda vivia em 22/01/1930, quando foi testemunha.', { aliveIn: 1930 }],
  ['Já era viúvo em 1920.', { aliveIn: 1920 }],
  ['Morreu em 27/04/1997, segundo o índice.', { aliveIn: 1997, deadBy: 1997 }],
  ['Talvez já era falecido em 1962.', {}],
  ['Faleceu antes de 06/02/1959.', { deadBy: 1959 }],
  ['Faleceu depois de 1930.', { aliveIn: 1930 }],
  ['Faleceu em 27/04/1997, segundo o índice.', { aliveIn: 1997, deadBy: 1997 }],
  ['Um livro diz que ele morreu em 1950.', {}],
])('reads the limit in "%s"', (note, limits) => {
  show({ notes: [note] });
  expect(lifeLimits('grandfather')).toStrictEqual({ ...untold, ...limits });
});

test('reads the year of the index of deaths, only for the person it names', () => {
  show({ sources: ['Índice de óbito de Gil (27/04/1957)', 'Índice de óbito de Ana (01/02/1940)'] });
  expect(lifeLimits('grandfather')).toStrictEqual({ ...untold, aliveIn: 1957, deadBy: 1957 });
});

test('takes the tightest limits when several papers speak', () => {
  show({ notes: ['Morreu antes de 1959.', 'Morreu antes de 1950.', 'Estava vivo em 1930.'] }, [
    documentWith('1945', { isDeceased: true, role: 'father' }),
    documentWith('1938', { age: '50 anos', role: 'witness' }),
  ]);
  expect(lifeLimits('grandfather')).toStrictEqual({
    aliveIn: 1938,
    birthYears: [BIRTH_YEAR],
    deadBy: 1945,
  });
});

test('ignores a paper that may be about someone else', () => {
  const match = { isProbable: true, personId: 'grandfather' };
  show({}, [
    documentWith('1945', { isDeceased: true, match, role: 'father' }),
    documentWith('1945', { isDeceased: true, match: { personId: 'elder' }, role: 'father' }),
    documentWith('', { isDeceased: true, role: 'father' }),
  ]);
  expect(lifeLimits('grandfather').deadBy).toBeNull();
});

test('takes the wedding, not a later note on the paper, as the time someone was alive', () => {
  const wedding = documentWith('1930', { age: '40 anos', role: 'groom' });
  const clue = documentWith('1950', { role: 'witness' });
  show({}, [
    { ...wedding, year: '1977' },
    { ...clue, isClue: true },
  ]);
  expect(lifeLimits('grandfather')).toStrictEqual({
    ...untold,
    aliveIn: 1930,
    birthYears: [WEDDING_BIRTH_YEAR],
  });
});

test('knows that the partner of a widow has died', () => {
  const family = questionFamily({ notes: ['Já era viúvo em 1920.'] });
  setFamily(family);
  expect(lifeLimits('grandmother').deadBy).toBe(WIDOWHOOD_YEAR);
});

test('searches the death only between what the papers prove', () => {
  show({ notes: ['Morreu antes de 06/02/1959.', 'Estava vivo em 1938.'] });
  expect(questionFor('grandfather')?.routes).toContainEqual(
    expect.objectContaining({ kind: RecordKind.DEATH, period: { from: 1938, to: 1959 } }),
  );
});

test('reads the notes of a person once, however many questions ask for the limits', () => {
  show({ notes: ['Já era falecido em 1962.'] });
  const first = lifeLimits('grandfather');
  expect(lifeLimits('grandfather')).toBe(first);
  show({ notes: ['Já era falecido em 1965.'] });
  expect(lifeLimits('grandfather').deadBy).toBe(OTHER_DEATH_YEAR);
});
