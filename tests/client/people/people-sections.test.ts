import { expect, test } from 'vitest';
import { peopleSections } from '#source/client/people/people-sections';
import { sampleFamily } from '#tests/support/sample-family';

test('puts who reads first and the others under their initial', () => {
  const { byInitial, viewerPeople } = peopleSections(sampleFamily.people, 'child');
  expect(viewerPeople.map(({ id }) => id)).toStrictEqual(['child']);
  const listed = byInitial.flatMap(({ people }) => people);
  expect(listed).toHaveLength(sampleFamily.people.length - 1);
  for (const { initial, people } of byInitial) {
    expect(people.every(({ name }) => name.startsWith(initial))).toBe(true);
  }
});

test('has no first row when nobody is known to be reading', () =>
  expect(peopleSections(sampleFamily.people, null).viewerPeople).toStrictEqual([]));
