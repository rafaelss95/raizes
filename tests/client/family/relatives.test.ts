import { beforeEach, expect, test } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { firstName, initials, splitName } from '#source/client/family/names';
import {
  ancestorDepths,
  ancestorDepthsWithSiblings,
  areFormerSpouses,
  childIds,
  descendantDepths,
  parentIds,
  partnerIds,
} from '#source/client/family/relatives';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson } from '#tests/support/scene-family';

beforeEach(() => setFamily(sampleFamily));

test('reads the close relatives of a person', () => {
  expect(parentIds('child')).toStrictEqual(['father', 'mother']);
  expect(childIds('father')).toStrictEqual(['child', 'half']);
  expect(partnerIds('father')).toStrictEqual(['mother', 'stepmother']);
  expect(partnerIds('companion')).toStrictEqual(['aunt']);
  expect(areFormerSpouses('mother', 'father')).toBe(true);
});

test('counts the generations up and down', () => {
  expect(Object.fromEntries(ancestorDepths('child'))).toStrictEqual({
    child: 0,
    father: 1,
    grandfather: 2,
    grandmother: 2,
    mother: 1,
  });
  expect(descendantDepths('grandfather').get('child')).toBe(
    ancestorDepths('child').get('grandfather'),
  );
  expect(ancestorDepthsWithSiblings('child').get('parents of aunt+mother')).toBe(
    ancestorDepths('child').get('grandfather'),
  );
});

test('keeps the shortest way to parents that nobody knows', () => {
  setFamily(familyWithPerson('father', { mother: 'aunt' }));
  expect(ancestorDepths('child').get('aunt')).toBe(ancestorDepths('child').get('grandfather'));
  expect(ancestorDepthsWithSiblings('child').get('parents of aunt+mother')).toBe(
    ancestorDepths('child').get('grandfather'),
  );
});

test('splits a name into the given name and the last surname', () => {
  expect(splitName(personOf('child'))).toStrictEqual({ givenName: 'Ana Clara', surname: 'Lago' });
  expect(splitName(personOf('grandfather'))).toStrictEqual({
    givenName: 'Gil',
    surname: 'Lago Filho',
  });
  expect(firstName('mother')).toBe('Clara');
  expect(initials('Eva do Vale')).toBe('EV');
});

test('gives the children by birth, whatever the order in the file', () => {
  const family = familyWithPerson('child', { birth: '1999' });
  setFamily(family);
  const older = { ...personOf('child'), birth: 'Por volta de 1990', id: 'older' };
  setFamily({ ...family, people: [...family.people, older] });
  expect(childIds('father')).toStrictEqual(['older', 'child', 'half']);
});
