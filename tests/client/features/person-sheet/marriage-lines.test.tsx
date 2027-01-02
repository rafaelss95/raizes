import { cleanup, render } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { marriagesOf } from '#source/client/family/marriages';
import { MarriageLines } from '#source/client/features/person-sheet/marriage-lines';
import { provenFacts } from '#source/client/panel/evidence';
import { SourceKind } from '#source/client/panel/source-links';
import { marriageListTexts } from '#source/client/texts/marriage-list-texts';
import { lineTexts } from '#tests/client/features/person-sheet/shown-sheet';
import { buttonsNamed } from '#tests/client/windows/served-screen';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const relationships = [
  {
    date: '02/03/1948',
    documentIds: ['book'],
    end: 'She died in 1949.',
    kind: RelationshipKind.SPOUSE,
    name: 'Zilda & Lago',
    note: 'The name is hard to read.',
    place: 'Porto, SP, Brasil',
    proof: Proof.ORIGINAL,
  },
  { kind: RelationshipKind.SPOUSE, otherChildren: ['Yara'], partnerId: 'grandmother' },
];
const changesById: Readonly<Record<string, Partial<Person>>> = { grandfather: { relationships } };

beforeEach(() =>
  setFamily({
    ...sceneFamily,
    documents: [sampleDocument],
    people: sceneFamily.people.map((person) =>
      Object.assign(structuredClone(person), changesById[person.id]),
    ),
  }),
);

function linesOfGrandfather(): ReadonlyArray<string> {
  cleanup();
  render(<MarriageLines marriages={marriagesOf(personOf('grandfather'))} />);
  return lineTexts();
}

test('writes who has no page as plain text, with the record to open', () => {
  const [first] = linesOfGrandfather();
  expect(first).toBe(
    '1º casamento, 1948|Zilda & Lago02/03/1948, Porto/SPComo terminou: she died in 1949.Filhos: nenhum conhecidoThe name is hard to read.',
  );
  expect(buttonsNamed('Zilda & Lago')).toStrictEqual([]);
  const wedding = provenFacts(personOf('grandfather')).at(-1);
  expect(wedding?.label).toBe('1º casamento, 1948');
  expect(wedding?.origins.map(({ source }) => source)).toStrictEqual([
    expect.objectContaining({ kind: SourceKind.DOCUMENT }),
  ]);
});

test('writes a partner of the tree as a way to the page', () => {
  const [, second] = linesOfGrandfather();
  expect(buttonsNamed(personOf('grandmother').name)).toHaveLength(1);
  expect(second).toContain(
    'Data não identificadaComo terminou: com a morte de Gil, em 03/04/1999.Filhos?Beto LagoTambém nos documentos: Yara',
  );
});

test('says nothing about an end that nobody knows', () => {
  const people = sceneFamily.people.map((person) => ({ ...person, isDeceased: true }));
  setFamily({
    ...sceneFamily,
    people: people.map((person) =>
      Object.assign(structuredClone(person), changesById[person.id], { death: '' }),
    ),
  });
  const marriages = marriagesOf(personOf('grandfather'));
  expect(marriages.map(({ end }) => end)).toContain(marriageListTexts.unknownEnd);
  expect(linesOfGrandfather().join('')).not.toContain('não se sabe');
});
