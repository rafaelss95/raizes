import type { Family, LevelChange, Person } from '#source/client/family/family-types';
import { Evidence, Proof, ScaleLevel, SubjectKind } from '#source/client/family/family-types';
import { sceneFamily } from '#tests/support/scene-family';

const CREATED_AT = '2026-03-04T12:00:00.000Z';
const NOTE = 'Os pais são muito prováveis. As datas combinam. Falta o batismo.';
const rise = {
  after: ScaleLevel.VERY_PROBABLE,
  before: ScaleLevel.PROBABLE,
  childId: 'father',
  createdAt: CREATED_AT,
} as const;
export const bothParents = [
  { ...rise, parentId: 'grandfather' },
  { ...rise, parentId: 'grandmother' },
];
const matched = {
  notes: [NOTE],
  parentageEvidence: Evidence.MATCH,
  parentageProof: Proof.PROBABLE,
};

function changedPerson(person: Person, changes: Partial<Person>): Person {
  return { ...person, ...changes };
}

export function familyAfter(
  levelChanges: ReadonlyArray<LevelChange>,
  father: Partial<Person> = matched,
): Family {
  return {
    ...sceneFamily,
    levelChanges,
    people: sceneFamily.people.map((person) =>
      person.id === 'father' ? changedPerson(person, father) : person,
    ),
    updates: [
      {
        createdAt: CREATED_AT,
        id: 'level-changes-1',
        subject: { id: CREATED_AT, kind: SubjectKind.LEVELS },
        title: 'Levels',
      },
    ],
  };
}
