import { expect, test } from 'vitest';
import type { StoredFamily, StoredPerson } from '#source/family-file/stored-family';
import { FamilySide, Proof } from '#source/client/family/family-types';
import { familyFileTexts } from '#source/client/texts/family-file-texts';
import { computedFamily, familyFromFile } from '#source/family-file/computed-family';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

function personIn(people: ReadonlyArray<StoredPerson>, id: string): unknown {
  return computedFamily(storedFamilyWith({ people })).people.find((person) => person.id === id);
}

test('refuses a text that is not the family file', () => {
  expect(
    ['', '{}', '{"people":[],"documents":[]}'].map((text) => familyFromFile(text)),
  ).toStrictEqual([null, null, null]);
});

test('computes the children, the generation, and who is outside the direct line', () => {
  const people = [
    storedPerson('start', { father: 'father', mother: 'mother' }),
    storedPerson('father', { father: 'grandfather' }),
    storedPerson('mother', { siblings: ['aunt'] }),
    storedPerson('grandfather'),
    storedPerson('aunt'),
    storedPerson('half', { father: 'father' }),
  ];
  expect(personIn(people, 'father')).toMatchObject({ children: ['start', 'half'], generation: 2 });
  expect(personIn(people, 'father')).not.toHaveProperty('isCollateral');
  expect(personIn(people, 'grandfather')).toMatchObject({ children: ['father'], generation: 3 });
  expect(personIn(people, 'aunt')).toMatchObject({ generation: 2, isCollateral: true });
  expect(personIn(people, 'half')).toMatchObject({ generation: 1, isCollateral: true });
});

test('puts the children in the order of birth, and leaves who has no date in place', () => {
  const people = [
    storedPerson('start'),
    storedPerson('second', { birth: '02/03/1951', father: 'start' }),
    storedPerson('undated', { father: 'start' }),
    storedPerson('first', { birth: 'Por volta de 1950', father: 'start' }),
  ];
  expect(personIn(people, 'start')).toMatchObject({ children: ['first', 'undated', 'second'] });
});

test('fills the texts of the family from the branches, the start person, and the last news', () => {
  const stored: StoredFamily = storedFamilyWith({
    branches: [
      { basePeople: ['start', 'other'], id: 'lago', name: 'Lago', side: FamilySide.FATHER },
      { basePeople: ['other'], id: 'vale', name: 'Vale', side: FamilySide.MOTHER },
    ],
    people: [storedPerson('start', { name: 'Ana Lago' }), storedPerson('other', { name: 'Bia' })],
    updates: [
      { createdAt: '2026-01-03T02:00:00Z', id: 'new', title: 'New' },
      { createdAt: '2026-01-01T12:00:00Z', id: 'old', title: 'Old' },
    ],
  });
  const { branches, brandLabel, description, reviewerName, updateText } = computedFamily(stored);
  expect({ brandLabel, description, reviewerName, updateText }).toStrictEqual({
    brandLabel: 'Raízes: Lago e Vale',
    description: 'A árvore genealógica da família Lago e Vale',
    reviewerName: 'Ana',
    updateText: 'Dados atualizados em 02/01/2026, por Ana Lago.',
  });
  expect(branches.map(({ explanation }) => explanation)).toStrictEqual([
    'os antepassados de Ana e de Bia e quem descende deles',
    'os antepassados de Bia e quem descende deles',
  ]);
});

test('says nothing about the last change without any news', () => {
  expect(computedFamily(storedFamilyWith({})).updateText).toBe('');
});

test('finds the branch of a hypothesis by its people', () => {
  const hypothesis = { bodyHtml: '', id: 'clue', isClue: true, title: 'Clue' };
  const { hypotheses } = computedFamily(
    storedFamilyWith({
      branches: [
        { basePeople: ['father'], id: 'lago', name: 'Lago', side: FamilySide.FATHER },
        { basePeople: ['mother'], id: 'vale', name: 'Vale', side: FamilySide.MOTHER },
      ],
      hypotheses: [
        { ...hypothesis, personIds: ['cousin'] },
        { ...hypothesis, isClue: false, personIds: ['mother'] },
        { ...hypothesis, branch: 'Lago or Vale' },
      ],
      people: [
        storedPerson('start', { father: 'father', mother: 'mother' }),
        storedPerson('father', { father: 'grandfather' }),
        storedPerson('mother'),
        storedPerson('grandfather'),
        storedPerson('uncle', { father: 'grandfather' }),
        storedPerson('cousin', { father: 'uncle' }),
      ],
    }),
  );
  expect(hypotheses.map(({ badge, branch }) => [badge, branch])).toStrictEqual([
    ['Pista', 'Ramo Lago'],
    [familyFileTexts.toCheck, 'Ramo Vale'],
    ['Pista', 'Lago or Vale'],
  ]);
});

test('names the small picture and the place, unless the file has its own words', () => {
  const sheet = { file: 'documents/doc-01.webp', height: 1, offset: 0, spine: 0, width: 1 };
  const document = {
    address: '',
    id: 'one',
    kind: 'Batismo',
    location: '',
    modernText: '',
    ownerIds: [],
    passages: [],
    people: [],
    sheets: [{ ...sheet, page: [0, 0, 1, 1] as const }],
    title: 'One',
    year: '1900',
  };
  const family = familyFromFile(
    JSON.stringify(
      storedFamilyWith({
        documents: [document, { ...document, thumbnail: 'documents/other.webp' }],
        places: {
          porto: { fromText: 'do Porto', name: 'Porto', position: [0, 0] },
          roma: { name: 'Roma', position: [0, 0] },
        },
      }),
    ),
  );
  expect(family?.documents.map(({ thumbnail }) => thumbnail)).toStrictEqual([
    'documents/doc-01-thumb.webp',
    'documents/other.webp',
  ]);
  expect(family?.places).toMatchObject({
    porto: { fromText: 'do Porto', inText: 'em Porto' },
    roma: { fromText: 'de Roma', inText: 'em Roma' },
  });
});

test('does not mark a birth as sure when only the baptism is known', () => {
  const baptism = '21/10/1862, Porto';
  const birth = 'Natural de Porto';
  expect(
    personIn([storedPerson('start', { baptism, baptismProof: Proof.ORIGINAL, birth })], 'start'),
  ).toMatchObject({ shortBirth: 'n. ~1862' });
});
