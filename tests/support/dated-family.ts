import type { Family, Person } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

const changes = new Map<string, Partial<Person>>([
  ['child', { birth: '02/03/2001, Vila Nova/XX' }],
  [
    'grandfather',
    { baptism: 'março/1930', birth: '01/02/1930', death: '03/04/1999', marriage: '05/06/1955' },
  ],
  ['grandmother', { marriage: '05/06/1955', shortBirth: '~1932' }],
]);

export function datedFamily(): Family {
  const people = sampleFamily.people.map((person) =>
    structuredClone({ ...person, ...changes.get(person.id) }),
  );
  return { ...sampleFamily, people };
}
