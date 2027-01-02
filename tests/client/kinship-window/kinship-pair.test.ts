import { expect, test } from 'vitest';
import {
  addressOf,
  otherPerson,
  pairFrom,
  pairOf,
  Slot,
  withPerson,
  withSlot,
} from '#source/client/kinship-window/kinship-pair';

test('asks for the first place that is empty', () => {
  expect(pairOf(null, null).choosing).toBe(Slot.FIRST);
  expect(pairOf('ana', null).choosing).toBe(Slot.SECOND);
  expect(pairOf('ana', 'beto').choosing).toBeNull();
});

test('fills the place that is open and goes on to the next one', () => {
  const first = withPerson(pairOf(null, null), 'ana');
  expect(first).toStrictEqual({ choosing: Slot.SECOND, first: 'ana', second: null });
  const both = withPerson(first, 'beto');
  expect(both).toStrictEqual({ choosing: null, first: 'ana', second: 'beto' });
  expect(withPerson(both, 'clara')).toStrictEqual(both);
});

test('closes an open place only when nobody is missing', () => {
  const both = pairOf('ana', 'beto');
  const open = withSlot(both, Slot.FIRST);
  expect(open.choosing).toBe(Slot.FIRST);
  expect(otherPerson(open)).toBe('beto');
  expect(otherPerson(withSlot(both, Slot.SECOND))).toBe('ana');
  expect(withSlot(open, Slot.FIRST)).toStrictEqual(both);
  expect(withSlot(pairOf('ana', null), Slot.SECOND).choosing).toBe(Slot.SECOND);
});

test('writes in the address only who is chosen', () => {
  expect(addressOf(pairOf('ana', null))).toBe('ana');
  expect(addressOf(pairOf('ana', 'beto'))).toBe('ana,beto');
});

test('reads from the address who is chosen', () => {
  expect(pairFrom('')).toStrictEqual(pairOf(null, null));
  expect(pairFrom('ana')).toStrictEqual(pairOf('ana', null));
  expect(pairFrom('ana,beto')).toStrictEqual(pairOf('ana', 'beto'));
});
