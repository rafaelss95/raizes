import { expect, test } from 'vitest';
import type { FamilyUpdate } from '#source/client/family/family-types';
import type { StoredFamily, StoredPerson } from '#source/family-file/stored-family';
import { levelProblems } from '#source/checks/level-rules';
import { Evidence, Proof, ScaleLevel, SubjectKind } from '#source/client/family/family-types';
import { computedFamily } from '#source/family-file/computed-family';
import { levelRecord } from '#source/family-file/level-record';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const CREATED_AT = '2030-02-01T12:00:00.000Z';
const NOTE = 'Os pais são prováveis. As listas combinam. Falta o batismo.';

function childWith(id: string, parentageEvidence: Evidence): StoredPerson {
  return storedPerson(id, {
    father: 'father',
    mother: 'mother',
    notes: [NOTE],
    parentageEvidence,
    parentageProof: Proof.PROBABLE,
  });
}

function familyOf(children: ReadonlyArray<StoredPerson>): StoredFamily {
  return storedFamilyWith({
    people: [children, storedPerson('father'), storedPerson('mother')].flat(),
    startPersonId: 'start',
  });
}

function recorded(before: StoredFamily, now: StoredFamily): StoredFamily {
  const first = levelRecord(JSON.stringify(before), CREATED_AT);
  const second = levelRecord(JSON.stringify({ ...now, ...first }), CREATED_AT);
  return { ...now, ...second };
}

function problemsOf(stored: StoredFamily): ReadonlyArray<string> {
  return levelProblems(JSON.stringify(stored), computedFamily(stored));
}

function updatesOf(stored: StoredFamily): ReadonlyArray<FamilyUpdate> {
  return computedFamily(stored).updates ?? [];
}

const weak = familyOf([childWith('start', Evidence.PAPERS)]);
const firm = familyOf([childWith('start', Evidence.MATCH)]);

test('starts the record without a change, and refuses a level out of date', () => {
  const first = { ...weak, ...levelRecord(JSON.stringify(weak), CREATED_AT) };
  expect(first.levelChanges).toStrictEqual([]);
  expect(problemsOf(first)).toStrictEqual([]);
  expect(problemsOf(weak)).toHaveLength(1);
  expect(problemsOf({ ...first, people: firm.people })).toHaveLength(1);
  expect(levelRecord('{}', CREATED_AT)).toBeNull();
  expect(levelProblems('{}', computedFamily(weak))).toStrictEqual([]);
});

test('tells the family who rose, with the reason, and hides what is only for the record', () => {
  const family = computedFamily(recorded(weak, firm));
  expect(family).not.toHaveProperty('knownLevels');
  expect(family.levelChanges?.map(({ parentId }) => parentId)).toStrictEqual(['father', 'mother']);
  expect(family.updates).toStrictEqual([
    {
      createdAt: CREATED_AT,
      detail: 'Pai e mãe: de Provável para Muito provável. As listas combinam.',
      id: 'level-changes-20300201120000000',
      subject: { id: 'start', kind: SubjectKind.PERSON },
      title: 'O parentesco de start subiu de nível',
    },
  ]);
});

test('joins the changes of one day in one notice', () => {
  const ids = ['start', 'second', 'third', 'fourth'];
  const before = familyOf(ids.map((id) => childWith(id, Evidence.PAPERS)));
  const now = familyOf(ids.map((id) => childWith(id, Evidence.COPY)));
  const [rise] = updatesOf(recorded(before, now));
  expect(rise).toMatchObject({
    detail: 'start, second e mais 2.',
    subject: { id: CREATED_AT, kind: SubjectKind.LEVELS },
    title: '4 parentescos subiram de nível',
  });
  const mixed = familyOf([childWith('start', Evidence.COPY), childWith('second', Evidence.PAPERS)]);
  const swapped = familyOf([
    childWith('start', Evidence.PAPERS),
    childWith('second', Evidence.COPY),
  ]);
  const [both] = updatesOf(recorded(mixed, swapped));
  expect(both).toMatchObject({
    detail: '1 subiu e 1 desceu: start e second.',
    title: '2 parentescos mudaram de nível',
  });
});

test('explains a confirmed link by its level, and drops the change of who left the tree', () => {
  const proven = storedPerson('start', { father: 'father', parentageProof: Proof.DOCUMENT });
  const before = storedPerson('start', {
    father: 'father',
    notes: [NOTE],
    parentageEvidence: Evidence.PAPERS,
    parentageProof: Proof.PROBABLE,
  });
  const family = recorded(familyOf([before]), familyOf([proven]));
  const [update] = updatesOf(family);
  expect(update?.detail).toContain('Pai: de Provável para Confirmado.');
  expect(family.levelChanges?.map(({ after }) => after)).toStrictEqual([ScaleLevel.CONFIRMED]);
  const gone = { ...family, people: [storedPerson('start')] };
  expect(computedFamily(gone).updates).toStrictEqual([]);
});
