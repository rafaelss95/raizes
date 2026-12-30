import type { Family, Person } from '#source/client/family/family-types';
import { wideFamily } from '#tests/support/wide-family';

const outerUncles = ['one', 'two', 'three', 'four', 'five', 'six'].map((name) => `uncle-${name}`);
const secondCousins = ['one', 'two', 'three'].map((name) => `second-cousin-${name}`);
const withoutParents = { father: '', mother: '' };
const changes = new Map<string, Partial<Person>>([
  ['cousin-of-father', { children: secondCousins }],
  ['great-aunt', { father: 'line-10', mother: 'line-11' }],
  ['line-10', { ...withoutParents, children: ['line-5', 'great-aunt'] }],
  ['line-11', { ...withoutParents, children: ['line-5', 'great-aunt'] }],
  ['line-6', withoutParents],
  ['line-7', withoutParents],
  ['line-8', { ...withoutParents, children: ['line-4', ...outerUncles] }],
  ['line-9', { ...withoutParents, children: ['line-4', ...outerUncles] }],
  ['old-uncle', { father: 'line-8', mother: 'line-9' }],
]);
const copies: ReadonlyMap<string, ReadonlyArray<string>> = new Map([
  ['old-uncle', outerUncles],
  ['second-cousin', secondCousins],
]);
export const familyWithInnerCousins: Family = {
  ...wideFamily,
  people: wideFamily.people.flatMap((person) => {
    const { id } = person;
    return (copies.get(id) ?? [id]).map((copy) =>
      Object.assign(structuredClone(person), changes.get(id), { id: copy }),
    );
  }),
};
