import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { RelationshipKind } from '#source/client/family/family-types';
import { recollectionsFor } from '#source/client/recollections/recollections';
import { recollectionFamily } from '#tests/support/recollection-family';

const TODAY = new Date('2026-12-31T12:00:00');

function idsFor(
  viewerId: string,
  changes: Readonly<Record<string, Partial<Person>>> = {},
): ReadonlyArray<string> {
  setFamily(recollectionFamily(changes));
  return recollectionsFor(viewerId, TODAY).map(({ id }) => id);
}

test('asks about the closest people first, and once about a couple', () => {
  expect(idsFor('viewer')).toStrictEqual([
    'birthday:mother',
    'parents:grandfather',
    'parents:grandmother',
    'wedding:grandfather+grandmother',
    'wedding-place:grandfather+grandmother',
    'birthplace:grandmother',
    'birth:grandmother',
  ]);
});

test('asks nobody outside the tree, and no guest', () => {
  expect(idsFor('stranger')).toStrictEqual([]);
  setFamily({ ...recollectionFamily(), isGuest: true });
  expect(recollectionsFor('viewer', TODAY)).toStrictEqual([]);
});

test('asks nothing of who lost someone close less than a year ago', () => {
  const death = { death: '01/02/2026', shortDeath: '01/02/2026' };
  expect(idsFor('viewer', { father: death })).toStrictEqual([]);
});

test('leaves out who died a short time ago, or at an unknown time', () => {
  const recent = { death: '01/02/2023', shortDeath: '01/02/2023' };
  expect(idsFor('viewer', { grandfather: recent }).join(' ')).not.toContain('grandfather');
  const unknown = { birth: '01/02/1938', death: '', shortBirth: '', shortDeath: '' };
  expect(idsFor('viewer', { grandfather: unknown }).join(' ')).not.toContain('grandfather');
});

test('leaves out who died as a child, and a place that nobody fills', () => {
  const child = { birth: '01/02/1970', shortBirth: 'n. 01/02/1970' };
  expect(idsFor('viewer', { grandfather: child }).join(' ')).not.toContain('grandfather');
  const isPlaceholder = true;
  expect(idsFor('viewer', { grandfather: { isPlaceholder } }).join(' ')).not.toContain(
    'grandfather',
  );
});

test.each<Partial<Person>>([
  { isMotherUndisclosed: true },
  { mother: 'mother' },
  { notes: ['Pai não declarado no registro.'] },
])('never asks about parents that the family may prefer not to tell: %o', (changes) => {
  expect(idsFor('viewer', { grandfather: changes })).not.toContain('parents:grandfather');
});

test.each<Readonly<Record<string, Partial<Person>>>>([
  { grandfather: { hasClosedMarriages: true } },
  {
    grandfather: {
      relationships: [{ kind: RelationshipKind.FORMER_SPOUSE, partnerId: 'grandmother' }],
    },
  },
  { mother: { father: 'grandfather' } },
])('never asks about the wedding of a couple with another story: %o', (changes) => {
  expect(idsFor('viewer', changes).join(' ')).not.toContain('wedding');
});

test('asks only who may have known the person', () => {
  const late = { birth: '03/04/1984, Porto/SP', shortBirth: 'n. 03/04/1984' };
  expect(idsFor('viewer', { viewer: late })).toStrictEqual(['birthday:mother']);
});

test('stops asking what the tree already says', () => {
  const marriage = '01/02/1925, Porto/SP';
  const known = idsFor('viewer', { grandfather: { marriage }, mother: { shortBirth: '19/12' } });
  expect(known.join(' ')).not.toMatch(/wedding|birthday/u);
});

test('asks the relatives of the partner by name', () => {
  expect(idsFor('mother')).toContain('parents:grandfather');
});
