import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { meetingStop } from '#source/client/scenes/journey/journey-meeting';
import { sceneFamily } from '#tests/support/scene-family';

function withoutFatherOrigin(person: Person): Person {
  const { origin: _origin, ...others } = person;
  return person.id === 'father' ? others : person;
}

beforeEach(() => {
  setFamily(sceneFamily);
});

test('tells both origins at once when the parents share the place', () => {
  const people = sceneFamily.people.map((person) =>
    Object.assign(structuredClone(person), { origin: { placeId: 'valley' } }),
  );
  setFamily({ ...sceneFamily, people });
  expect(meetingStop('child')?.sentence).toContain('Beto e Clara são do Vale.');
});

test('has no meeting when nothing is known about the parents', () => {
  const people = sceneFamily.people.map(({ origin: _origin, ...person }) => person);
  setFamily({ ...sceneFamily, people });
  expect(meetingStop('child')).toBeNull();
  expect(meetingStop('grandfather')).toBeNull();
});

test('tells where the family of a parent came from', () => {
  const people = sceneFamily.people.map((person) => withoutFatherOrigin(person));
  setFamily({ ...sceneFamily, meetings: [], people });
  const stop = meetingStop('child');
  expect(stop?.placeId).toBeNull();
  expect(stop?.sourceIds).toStrictEqual(['grandfather', 'grandmother']);
  expect(stop?.sentence).toMatch(/^A família de Beto era da Ilha.* do Vale/u);
});
