import type { Family, Person } from '#source/client/family/family-types';
import { LifeFact } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

const BIRTHDAY = '02/03/2001';

export function twinFamily(changes: TwinChanges = {}): Family {
  return familyWith({
    child: { birth: BIRTHDAY, ...changes.child },
    half: {
      birth: BIRTHDAY,
      mother: 'mother',
      places: [{ fact: LifeFact.BIRTH, label: 'Naturalidade', place: 'Paraíba, Brasil' }],
      ...changes.half,
    },
    stepmother: { children: [], ...changes.stepmother },
  });
}

type TwinChanges = {
  child?: Partial<Person>;
  half?: Partial<Person>;
  stepmother?: Partial<Person>;
};
