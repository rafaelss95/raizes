import { expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import { TextPart } from '#source/client/family/document-text';
import { Proof, Sex, SubjectKind } from '#source/client/family/family-types';
import { changeTitle } from '#source/client/texts/tree-news-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { changedFamily } from '#source/client/tree-changes/changed-family';
import { familyWith } from '#tests/support/linked-family';
import { mapFamily } from '#tests/support/map-family';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';
import { sceneFamily } from '#tests/support/scene-family';
import {
  addedPerson,
  birthEdit,
  childAddition,
  editOf,
  entryOf,
  newBirth,
} from '#tests/support/tree-entries';

const SECOND = 2;
const THIRD = 3;

function grandfatherAfter(
  entries: ReadonlyArray<TreeEntry>,
  family: Family = sampleFamily,
): Person | undefined {
  return changedFamily(family, entries).people.find(({ id }) => id === 'grandfather');
}

test('keeps the built family when nothing changed', () => {
  expect(changedFamily(sampleFamily, [])).toBe(sampleFamily);
});

test('writes a new fact on the person and tells the family', () => {
  const entries = [entryOf(1, birthEdit, { authorId: 'child' })];
  expect(grandfatherAfter(entries)).toMatchObject({
    birth: newBirth.text,
    birthProof: Proof.CERTIFICATE,
    place: newBirth.place,
    shortBirth: newBirth.card,
  });
  expect(changedFamily(sampleFamily, entries).updates).toStrictEqual([
    {
      authorId: 'child',
      createdAt: '2026-03-01T12:00:00.000Z',
      detail: 'Nascimento',
      id: 'tree-change-00000001',
      subject: { id: 'grandfather', kind: SubjectKind.PERSON },
      title: changeTitle(birthEdit, 'Gil Lago Filho'),
    },
  ]);
});

test('spares the sender of the suggestion a second notice', () => {
  const entries = [entryOf(1, birthEdit, { isOwn: true })];
  expect(changedFamily(sampleFamily, entries).updates).toStrictEqual([]);
});

test('takes a change back, and puts it again', () => {
  const undo = entryOf(SECOND, { changeId: '00000001', kind: ChangeKind.UNDO });
  const redo = entryOf(THIRD, { changeId: '00000001', kind: ChangeKind.REDO });
  const edit = entryOf(1, birthEdit);
  expect(changedFamily(sampleFamily, [undo, edit])).toBe(sampleFamily);
  expect(grandfatherAfter([redo, undo, edit])?.birth).toBe(newBirth.text);
});

test('lets the family file win over an older change', () => {
  const people = sampleFamily.people.map((person) => ({ ...person, shortBirth: 'n. 1929' }));
  const family = { ...sampleFamily, people };
  expect(grandfatherAfter([entryOf(1, birthEdit)], family)?.shortBirth).toBe('n. 1929');
});

test('edits a person who was added on the site', () => {
  const name = editOf(addedPerson.id, { facts: {} }, { facts: {}, name: 'Nico Vale', sex: null });
  const { people } = changedFamily(sampleFamily, [
    entryOf(1, childAddition),
    entryOf(SECOND, name),
  ]);
  const person = people.find(({ id }) => id === addedPerson.id);
  expect(person?.name).toBe('Nico Vale');
  expect(person?.sex).toBeUndefined();
  expect(changedFamily(sampleFamily, [entryOf(SECOND, name)])).toBe(sampleFamily);
});

test('changes the details that are not facts', () => {
  const base = { facts: {}, isDeceased: false, name: 'Helena Serra Lago', parentageProof: null };
  const values = { facts: {}, isDeceased: true, name: 'Helena', parentageProof: Proof.BOOK };
  const edit = editOf('grandmother', { ...base, sex: Sex.FEMALE }, { ...values, sex: Sex.MALE });
  const { people, updates } = changedFamily(sampleFamily, [entryOf(1, edit)]);
  const person = people.find(({ id }) => id === 'grandmother');
  expect(person).toMatchObject({
    isDeceased: true,
    name: 'Helena',
    parentageProof: Proof.BOOK,
    sex: Sex.MALE,
  });
  expect(updates?.at(0)?.detail).toBe('Nome, sexo, falecimento e filiação');
});

test('edits the notes of a person', () => {
  const values = { facts: {} };
  const notes = { added: ['One'], edited: [], removed: [] };
  const people = [{ base: values, notes, personId: 'grandfather', values }];
  expect(grandfatherAfter([entryOf(1, { kind: ChangeKind.EDIT, people })])?.notes).toStrictEqual([
    'One',
  ]);
});

test('clears a fact, its place, and the card of the tree', () => {
  const base = {
    card: 'n. 01/02/1930',
    place: 'Ilha, Brasil',
    proof: null,
    text: 'Por volta de 1930, Ilha',
  };
  const empty = { card: '', place: '', proof: null, text: '' };
  const edit = editOf('grandfather', { facts: { birth: base } }, { facts: { birth: empty } });
  const changed = grandfatherAfter([entryOf(1, edit)], mapFamily);
  expect(changed?.shortBirth).toBe('');
  expect(changed?.places?.map(({ place }) => place)).not.toContain('Ilha, Brasil');
  expect(changed).not.toHaveProperty('birth');
});

test('takes a hypothesis out of the list once', () => {
  const family = { ...sampleFamily, hypotheses: sampleHypotheses };
  const change = { hypothesisId: 'outside', kind: ChangeKind.HYPOTHESIS, title: 'Clue' } as const;
  const { hypotheses, updates } = changedFamily(family, [
    entryOf(1, change),
    entryOf(SECOND, change),
  ]);
  expect(hypotheses.map(({ id }) => id)).toStrictEqual(['inside']);
  expect(updates).toHaveLength(1);
});

test('changes the text of a document while it is the one that was corrected', () => {
  const correction = {
    base: 'Sample text',
    documentId: 'book',
    kind: ChangeKind.TEXT,
    part: TextPart.SUMMARY,
    text: 'Better text',
    title: 'Sample book',
  } as const;
  const changed = changedFamily(sceneFamily, [entryOf(1, correction)]);
  expect(changed.documents).toMatchObject([{ modernText: 'Better text' }]);
  expect(changed.updates).toMatchObject([
    { detail: 'Sample book', subject: { id: 'book', kind: SubjectKind.DOCUMENT } },
  ]);
  const late = changedFamily(sceneFamily, [entryOf(1, { ...correction, base: 'Older text' })]);
  expect(late.documents).toBe(sceneFamily.documents);
});

test('drops the source of a fact whose text changed', () => {
  const factSources = { birth: ['record'], death: ['other'] };
  const people = sampleFamily.people.map((person) => ({ ...person, factSources }));
  expect(
    grandfatherAfter([entryOf(1, birthEdit)], { ...sampleFamily, people })?.factSources,
  ).toStrictEqual({ death: ['other'] });
});

test('takes a probable link out until the family file proves it', () => {
  const removal = {
    kind: ChangeKind.LINK,
    personId: 'father',
    reason: 'Another baptism',
    relativeIds: ['grandfather', 'grandmother'],
  } as const;
  const entries = [entryOf(1, removal)];
  const changed = changedFamily(
    familyWith({ father: { parentageProof: Proof.PROBABLE } }),
    entries,
  );
  expect(changed.people.map(({ id }) => id)).not.toContain('grandfather');
  expect(changed.updates).toMatchObject([
    {
      detail: 'Another baptism',
      subject: { id: 'father' },
      title: changeTitle(removal, 'Beto Lago'),
    },
  ]);
  const proven = familyWith({ father: { parentageProof: Proof.DOCUMENT } });
  expect(changedFamily(proven, entries)).toBe(proven);
});

test('tells about a relative at the side who left, without a link to the sheet', () => {
  const removal = {
    kind: ChangeKind.LINK,
    personId: 'half',
    reason: 'Told',
    relativeIds: ['father', 'stepmother'],
  } as const;
  const family = familyWith({ half: { parentageProof: Proof.PROBABLE } });
  const { updates = [] } = changedFamily(family, [entryOf(1, removal)]);
  expect(updates).toHaveLength(1);
  expect(updates.at(0)).not.toHaveProperty('subject');
});
