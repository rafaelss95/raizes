import { expect, test } from 'vitest';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { levelProofProblems } from '#source/checks/level-proof-rules';
import { DocumentRole } from '#source/client/family/document-record';
import { Evidence, Proof } from '#source/client/family/family-types';
import { laterKinds } from '#source/client/texts/archive-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { computedFamily } from '#source/family-file/computed-family';
import { MatchClue } from '#source/family-file/stored-family';
import { sampleRecord } from '#tests/support/sample-document';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const ADDRESS = 'https://example.com/baptism';
const COPY = 'Batismo de 1700, em cópia publicada';
const confirmed = { parentageProof: Proof.DOCUMENT };
const UNPROVEN = 'Person 1 of the family data has a confirmed father without the document';
const BARE_NOTE = confidenceTexts.doubtNote({ missing: '', reason: 'Os nomes combinam' });
const weak = {
  notes: ['Os pais são muito prováveis. Os nomes combinam. Falta o batismo.'],
  parentageProof: Proof.PROBABLE,
};
const match = { ...weak, parentageEvidence: Evidence.MATCH };

function problemsWith(
  child: Partial<StoredPerson>,
  documents: ReadonlyArray<StoredDocument> = [],
): ReadonlyArray<string> {
  const people = [storedPerson('start', { father: 'father', ...child }), storedPerson('father')];
  const stored = storedFamilyWith({ documents, people });
  return levelProofProblems(JSON.stringify(stored), computedFamily(stored));
}

function confirmedBy(...sources: ReadonlyArray<string>): Partial<StoredPerson> {
  return { ...confirmed, parentSources: [{ id: 'father', sources }] };
}

function paperWith(role: DocumentRole, childRole: DocumentRole): StoredDocument {
  const isChildOf = childRole === DocumentRole.CHILD;
  return sampleRecord({
    record: {
      facts: [],
      people: [
        {
          id: '1',
          match: { personId: 'start' },
          name: 'Ana',
          places: [],
          role: childRole,
          ...(isChildOf && { of: '2' }),
        },
        {
          id: '2',
          match: { personId: 'father' },
          name: 'Beto',
          places: [],
          role,
          ...(!isChildOf && { of: '1' }),
        },
      ],
    },
  });
}

test('refuses a confirmed parent whom no document names', () => {
  expect(problemsWith(confirmed)).toStrictEqual([`${UNPROVEN} that names the father`]);
  const witness = paperWith(DocumentRole.WITNESS, DocumentRole.BAPTIZED);
  expect(problemsWith(confirmed, [witness])).toHaveLength(1);
});

test('reads the parent in the record of a document', () => {
  const baptism = paperWith(DocumentRole.FATHER, DocumentRole.BAPTIZED);
  expect(problemsWith(confirmed, [baptism])).toStrictEqual([]);
  expect(
    problemsWith(confirmed, [paperWith(DocumentRole.DECEASED, DocumentRole.CHILD)]),
  ).toStrictEqual([]);
  expect(problemsWith(confirmed, [{ ...baptism, isClue: true }])).toHaveLength(1);
  expect(
    [...laterKinds].flatMap((kind) => problemsWith(confirmed, [{ ...baptism, kind }])),
  ).toHaveLength(laterKinds.size);
});

test('takes two papers that together cite the person and the parent', () => {
  const papers = [
    sampleRecord({ id: 'will', ownerIds: ['start'] }),
    sampleRecord({ id: 'inventory', people: ['father'] }),
  ];
  expect(problemsWith(confirmedBy('will', 'inventory'), papers)).toStrictEqual([]);
  expect(problemsWith(confirmedBy('will'), papers)).toHaveLength(1);
  expect(problemsWith(confirmedBy(ADDRESS))).toStrictEqual([]);
  expect(problemsWith(confirmedBy())).toHaveLength(1);
  expect(problemsWith({ ...confirmedBy(ADDRESS), father: 'start' })).toHaveLength(1);
  expect(problemsWith(confirmedBy('gone'), papers)).toStrictEqual([
    'Person 1 of the family data has a source of the father that does not exist',
  ]);
});

test('asks who in the family told it', () => {
  expect(problemsWith({})).toStrictEqual([
    'Person 1 of the family data has a father confirmed by the family without who told it',
  ]);
  expect(problemsWith({ sources: ['{person:father}'] })).toStrictEqual([]);
});

test('asks for the copy of a very probable parent', () => {
  const copied = { ...weak, parentageEvidence: Evidence.COPY, sources: [COPY] };
  expect(problemsWith(copied)).toStrictEqual([
    'Person 1 of the family data has a very probable father without the copy that names the father',
  ]);
  expect(
    problemsWith({ ...copied, parentSources: [{ id: 'father', sources: [COPY] }] }),
  ).toStrictEqual([]);
});

test('counts the clues of a match, and asks for fewer when a paper tells a kinship', () => {
  const problems = [
    'Person 1 of the family data has a very probable father without enough clues that match',
  ];
  const withClues = (...matchClues: ReadonlyArray<MatchClue>): ReadonlyArray<string> =>
    problemsWith({ ...match, matchClues });
  const { DATE, PARENT_NAME, PLACE, SHARED_NAME, SIBLING } = MatchClue;
  expect(problemsWith(match)).toStrictEqual(problems);
  expect(withClues(PARENT_NAME, PLACE)).toStrictEqual(problems);
  expect(withClues(PARENT_NAME, PLACE, PLACE)).toStrictEqual(problems);
  expect(withClues(PARENT_NAME, PLACE, DATE)).toStrictEqual([]);
  expect(withClues(SIBLING)).toStrictEqual(problems);
  expect(withClues(SIBLING, SHARED_NAME)).toStrictEqual([]);
});

test('weighs each parent by its own evidence', () => {
  const people = [
    storedPerson('start', {
      ...weak,
      father: 'father',
      mother: 'mother',
      parentageEvidence: Evidence.PAPERS,
      strongerParent: { evidence: Evidence.DOCUMENT, id: 'mother' },
    }),
    storedPerson('father'),
    storedPerson('mother'),
  ];
  const stored = storedFamilyWith({ people });
  expect(levelProofProblems(JSON.stringify(stored), computedFamily(stored))).toStrictEqual([
    'Person 1 of the family data has a confirmed mother without the document that names the mother',
  ]);
});

test('asks a weak link what is missing', () =>
  expect(
    problemsWith({ ...weak, notes: [BARE_NOTE], parentageEvidence: Evidence.BOOK }),
  ).toStrictEqual(['Person 1 of the family data has weak parents without what is missing']));

test('keeps the proofs out of the family that the page reads', () => {
  const stored = storedFamilyWith({
    people: [
      storedPerson('start', {
        matchClues: [MatchClue.DATE],
        parentSources: [{ id: 'father', sources: [ADDRESS] }],
      }),
    ],
  });
  const [person] = computedFamily(stored).people;
  expect(person).not.toHaveProperty('matchClues');
  expect(person).not.toHaveProperty('parentSources');
});
