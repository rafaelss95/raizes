import type { Family, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';

const PARENTS_NOTE = 'Os pais são prováveis. Só um indício. Falta o batismo.';

export function familyOfLines(
  lines: Lines,
  changes: Readonly<Record<string, Partial<Person>>> = {},
): Family {
  const ids = new Set([Object.keys(lines), Object.values(lines).flat()].flat());
  const people = [...ids].map((id) => personIn(lines, id, changes[id] ?? {}));
  return { ...sampleFamily, branches: [], people };
}

export function marriedTo(...partnerIds: ReadonlyArray<string>): Partial<Person> {
  return { relationships: partnerIds.map((partnerId) => spouseOf(partnerId)) };
}

export const probableParents: Partial<Person> = {
  notes: [PARENTS_NOTE, 'Another note'],
  parentageProof: Proof.PROBABLE,
};

function personIn(lines: Lines, id: string, changes: Partial<Person>): Person {
  const [father, mother] = lines[id] ?? [];
  return {
    children: Object.keys(lines).filter((child) => lines[child]?.includes(id) === true),
    generation: 1,
    id,
    links: [],
    name: `Name of ${id}`,
    notes: [],
    proof: Proof.DOCUMENT,
    relationships: [],
    shortBirth: '',
    ...(father != null && { father }),
    ...(mother != null && { mother }),
    ...changes,
  };
}

type Lines = Readonly<Record<string, ReadonlyArray<string>>>;
