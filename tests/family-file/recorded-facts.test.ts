import { expect, test } from 'vitest';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { DocumentFactKind, DocumentRole } from '#source/client/family/document-record';
import { LifeFact, Proof, Sex } from '#source/client/family/family-types';
import { computedFamily } from '#source/family-file/computed-family';
import { citedPerson, recordedDocument } from '#tests/support/recorded-document';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const isAna = { match: { personId: 'ana' } };
const isPerhapsAna = { match: { isProbable: true, personId: 'ana', reason: 'Same name' } };
const lake = { name: 'Lago', position: [0, 0] as const, state: 'SP' };
const coast = { fromText: 'da Costa', name: 'Costa', position: [0, 0] as const };

function anaWith(
  documents: ReadonlyArray<StoredDocument>,
  changes: Partial<StoredPerson> = {},
): unknown {
  const people = [storedPerson('ana', changes)];
  const places = { coast, lake };
  return computedFamily(storedFamilyWith({ documents, people, places })).people.at(0);
}

function deathOf(year: string, changes: object = {}): StoredDocument {
  return recordedDocument([citedPerson('1', { ...isAna, ...changes })], {
    facts: [{ date: `02/03/${year}`, kind: DocumentFactKind.DEATH, places: [] }],
    id: `death-${year}`,
    kind: 'Óbito',
    year,
  });
}

test('leaves a person that no document cites as written', () => {
  const ana = anaWith([deathOf('1950', { match: { personId: 'other' } })]);
  expect(ana).not.toHaveProperty('birth');
  expect(ana).not.toHaveProperty('death');
  expect(ana).not.toHaveProperty('factSources');
});

test('dates the birth from the youngest age, with the place', () => {
  const birthplace = { name: 'Lago', placeId: 'lake' };
  const documents = [
    deathOf('1950', { age: '80 anos' }),
    deathOf('1900', { age: '27 anos', birthplace }),
  ];
  expect(anaWith(documents)).toMatchObject({
    birth: 'Por volta de 1873, natural de Lago/SP (óbito de 1900, com a idade de 27 anos)',
    birthProof: Proof.DOCUMENT,
    factSources: { [LifeFact.BIRTH]: ['death-1900'] },
    shortBirth: 'n. ~1873',
  });
  expect(anaWith(documents, { birth: '1870' })).toMatchObject({ birth: '1870' });
});

test('tells the birthplace alone, and none when the documents disagree', () => {
  const onCoast = deathOf('1900', { birthplace: { name: 'Costa', placeId: 'coast' } });
  const onLake = deathOf('1901', { birthplace: { name: 'Lago', placeId: 'lake' } });
  expect(anaWith([onCoast])).toMatchObject({ birth: 'Natural da Costa (óbito de 1900)' });
  expect(anaWith([onCoast, onLake])).not.toHaveProperty('birth');
});

test('limits the death by the first document that says so', () => {
  const documents = [deathOf('1950', { isDeceased: true }), deathOf('1940', { isDeceased: true })];
  expect(anaWith(documents, { sex: Sex.FEMALE })).toMatchObject({
    death: 'Antes de 02/03/1940 (já falecida: óbito de 1940)',
    factSources: { [LifeFact.DEATH]: ['death-1940'] },
  });
  const undated = recordedDocument([citedPerson('1', { ...isAna, isDeceased: true })]);
  expect(anaWith([undated])).toMatchObject({
    death: 'Antes de 1901 (já falecido: batismo de 1901)',
  });
});

test('counts a probable document only when the tree already uses it', () => {
  const documents = [
    deathOf('1950', { ...isPerhapsAna, age: '50 anos', role: DocumentRole.DECEASED }),
  ];
  expect(anaWith(documents)).not.toHaveProperty('birth');
  expect(anaWith(documents, { factSources: { [LifeFact.DEATH]: ['death-1950'] } })).toMatchObject({
    birthProof: Proof.PROBABLE,
  });
});

test('names the documents that tell each fact', () => {
  const married = { ...isAna, role: DocumentRole.BRIDE };
  const facts = [
    { kind: DocumentFactKind.MARRIAGE, places: [] },
    { kind: DocumentFactKind.DEATH, of: '1', places: [] },
  ];
  const documents = [recordedDocument([citedPerson('1', married)], { facts, id: 'wedding' })];
  expect(anaWith(documents)).toMatchObject({
    factSources: { [LifeFact.DEATH]: ['wedding'], [LifeFact.MARRIAGE]: ['wedding'] },
  });
});

test('tells the occupation in the words of today, unless someone wrote one', () => {
  const documents = [
    deathOf('1900', { occupation: 'Commerciante' }),
    deathOf('1901', { occupation: 'commerciante' }),
    deathOf('1902', { occupation: 'alferes' }),
  ];
  const written = [{ label: 'Profissão', text: 'Médica' }];
  expect(anaWith(documents)).toMatchObject({
    details: [{ label: 'Profissão em 1900', text: 'Comerciante (óbito de 1900).' }],
  });
  expect(anaWith(documents, { details: written })).toMatchObject({ details: written });
});
