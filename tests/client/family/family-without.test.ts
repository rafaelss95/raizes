import { expect, test } from 'vitest';
import { DocumentRole } from '#source/client/family/document-record';
import {
  DiscoveryTopic,
  Evidence,
  FamilySide,
  Proof,
  RecordName,
  SubjectKind,
} from '#source/client/family/family-types';
import {
  familyWithout,
  withoutParents,
  withoutSiblings,
} from '#source/client/family/family-without';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleIndexRecord } from '#tests/support/scene-family';
import { familyOfLines, marriedTo } from '#tests/support/unlinked-family';

const gone = new Set(['elder']);
const line = { box: [0, 0, 1, 1, 0, 1], text: 'Line' } as const;
const names = ['elder', 'father'].map((personId) => ({ end: 1, personId, start: 0 }));
const shared = sampleRecord({
  address: 'https://example.com/shared',
  id: 'shared',
  ownerIds: ['elder', 'father'],
  passages: [{ box: [0, 0, 1, 1], lines: [line, { ...line, names }], sheet: 0 }],
  people: ['elder'],
  record: {
    facts: [],
    people: ['elder', 'father'].map((personId) => ({
      id: personId,
      match: { personId },
      name: personId,
      places: [],
      role: DocumentRole.MENTIONED,
    })),
  },
});
const own = sampleRecord({
  address: 'https://example.com/own',
  id: 'own',
  ownerIds: ['elder'],
  people: [],
});
const base = familyOfLines(
  { child: ['father'], father: ['elder'] },
  {
    child: { godparents: [{ note: 'Told', personId: 'elder' }, { name: 'Outside' }] },
    father: { ...marriedTo('elder', 'mother'), godchildren: [{ personId: 'elder' }] },
  },
);
const discovery = {
  documentIds: [],
  label: 'Label',
  text: 'Text',
  title: 'Title',
  topic: DiscoveryTopic.LIFE,
};
const hypothesis = { badge: '', bodyHtml: '', branch: '', isClue: false, title: 'Title' };
const branch = { explanation: '', name: '', side: FamilySide.FATHER };
const family = {
  ...base,
  branches: [
    { ...branch, basePeople: ['elder'], id: 'old' },
    { ...branch, basePeople: ['elder', 'father'], id: 'kept' },
  ],
  discoveries: [
    { ...discovery, id: 'about-elder', personIds: ['elder', 'father'] },
    { ...discovery, documentIds: ['own'], id: 'about-document', personIds: ['father'] },
    { ...discovery, id: 'about-father', personIds: ['father'] },
  ],
  documents: [shared, own],
  hypotheses: [
    { ...hypothesis, id: 'old', personIds: ['elder'] },
    { ...hypothesis, id: 'both', personIds: ['elder', 'father'] },
    { ...hypothesis, id: 'open' },
  ],
  indexRecords: [
    { ...sampleIndexRecord, address: 'https://example.com/own', id: 'own', ownerIds: [] },
    { ...sampleIndexRecord, id: 'elder', ownerIds: ['elder'] },
    { ...sampleIndexRecord, id: 'shared', ownerIds: ['father'] },
  ],
  meetings: [{ father: 'elder', mother: 'mother', placeId: 'place' }],
  recordRemarks: [{ record: RecordName.OLDEST_DOCUMENT, subjectId: 'own' }],
  updates: ['elder', 'father'].map((id) => ({
    createdAt: '',
    id,
    subject: { id, kind: SubjectKind.PERSON },
    title: id,
  })),
};

function idsOf(items: ReadonlyArray<Identified> | undefined): ReadonlyArray<string> {
  return (items ?? []).map(({ id }) => id);
}

test('leaves no trace of who is out in any list of the site', () => {
  const after = familyWithout(family, gone);
  expect(idsOf(after.people)).toStrictEqual(['child', 'father']);
  expect(idsOf(after.branches)).toStrictEqual(['kept']);
  expect(idsOf(after.discoveries)).toStrictEqual(['about-father']);
  expect(idsOf(after.documents)).toStrictEqual(['shared']);
  expect(idsOf(after.hypotheses)).toStrictEqual(['both', 'open']);
  expect(idsOf(after.indexRecords)).toStrictEqual(['shared']);
  expect(idsOf(after.updates)).toStrictEqual(['father']);
  expect(after.meetings).toStrictEqual([]);
  expect(after.recordRemarks).toStrictEqual([]);
  expect(JSON.stringify(after)).not.toContain('"personId":"elder"');
  expect(after.documents.at(0)?.record?.people.map(({ name }) => name)).toStrictEqual([
    'elder',
    'father',
  ]);
});

test('keeps the name of a godparent who left', () => {
  const [child, father] = familyWithout(family, gone).people;
  expect(child?.godparents).toStrictEqual([
    { name: 'Name of elder', note: 'Told' },
    { name: 'Outside' },
  ]);
  expect(father?.godchildren).toStrictEqual([{ name: 'Name of elder' }]);
});

test('changes nothing when nobody leaves', () =>
  expect(familyWithout(family, new Set())).toBe(family));

test('keeps the other siblings', () => {
  const { people } = familyOfLines({ child: [] }, { child: { siblings: ['one', 'other'] } });
  expect(people.map((person) => withoutSiblings(person, new Set(['one'])))).toMatchObject([
    { siblings: ['other'] },
  ]);
});

test('confirms the parent in a document once the probable one is gone', () => {
  const child = {
    notes: ['Os pais são prováveis. Só um indício.', 'Another note'],
    parentageEvidence: Evidence.PAPERS,
    parentageProof: Proof.PROBABLE,
    strongerParent: { evidence: Evidence.DOCUMENT, id: 'father' },
  };
  const { people } = familyOfLines({ child: ['father', 'mother'] }, { child });
  const kept = people
    .map((person) => withoutParents(person, new Set(['mother'])))
    .find(({ id }) => id === 'child');
  expect(kept).toMatchObject({
    father: 'father',
    notes: ['Another note'],
    parentageProof: Proof.DOCUMENT,
  });
  expect(kept).not.toHaveProperty('parentageEvidence');
  expect(kept).not.toHaveProperty('strongerParent');
});

type Identified = { id: string };
