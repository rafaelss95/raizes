import { beforeEach, expect, test } from 'vitest';
import { traitLook } from '#source/client/controls/trait-options';
import { setFamily } from '#source/client/family/family-store';
import { TraitKind } from '#source/client/family/person-traits';
import { traitNames } from '#source/client/texts/trait-texts';
import { mapFamily } from '#tests/support/map-family';

beforeEach(() => {
  setFamily(mapFamily);
});

test('lists the values by name, and the unknown one last', () => {
  const { hasSearch, options } = traitLook(TraitKind.ERAS);
  expect(hasSearch).toBe(false);
  expect(options.map(({ text }) => text)).toStrictEqual([
    'Século 19',
    'Século 20',
    'Século 21',
    traitNames.undated,
  ]);
});

test.each([TraitKind.PLACES, TraitKind.SURNAMES])(
  'offers a search in the long list of %s',
  (kind) => {
    expect(traitLook(kind).hasSearch).toBe(true);
  },
);
