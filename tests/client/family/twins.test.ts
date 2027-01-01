import { expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { twinIds, twinsWord, twinWord, withTwinsTogether } from '#source/client/family/twins';
import { guestFamily } from '#source/client/guest/guest-family';
import { twinFamily } from '#tests/support/twin-family';

test('finds the siblings of one mother born on the same day', () => {
  setFamily(twinFamily());
  expect(twinIds('child')).toStrictEqual(['half']);
  expect(twinIds('half')).toStrictEqual(['child']);
  expect(twinWord('child')).toBe('gêmea');
  expect(twinWord('half')).toBe('gêmeo');
  expect(twinsWord(['child', 'half'])).toBe('gêmeos');
});

test('needs the whole date and the same mother', () => {
  setFamily(twinFamily({ child: { birth: 'março de 2001' }, half: { birth: 'março de 2001' } }));
  expect(twinIds('child')).toStrictEqual([]);
  setFamily(twinFamily({ half: { mother: 'stepmother' } }));
  expect(twinWord('child')).toBeNull();
  setFamily(twinFamily({ half: { birth: '03/03/2001' } }));
  expect(twinWord('child')).toBeNull();
});

test('counts more than one twin', () => {
  const birth = '02/03/2001';
  setFamily(twinFamily({ stepmother: { birth, mother: 'mother' } }));
  expect(twinWord('child')).toBe('trigêmea');
  expect(twinsWord(['child', 'stepmother', 'half'])).toBe('trigêmeos');
  expect(withTwinsTogether(['child', 'aunt', 'half'])).toStrictEqual(['child', 'half', 'aunt']);
});

test('tells a guest nothing about the twins who are alive', () => {
  setFamily(guestFamily(twinFamily({ half: { isDeceased: true } })));
  expect(twinIds('half')).toStrictEqual([]);
  expect(twinIds('child')).toStrictEqual([]);
});
