import { beforeEach, expect, test } from 'vitest';
import type { AncestorOrigins, OriginPlace } from '#source/client/family/ancestor-origins';
import type { Person, PersonPlace } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import {
  ancestorOrigins,
  findOrigin,
  OriginClue,
  totalShare,
  UNKNOWN_KEY,
} from '#source/client/family/ancestor-origins';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { familyWith } from '#tests/support/linked-family';

const HALF = 0.5;
const QUARTER = 0.25;
const WHOLE = 1;
const proven = { proof: Proof.ORIGINAL };

function bornIn(place: string, changes: Partial<PersonPlace> = {}): Partial<Person> {
  return { places: [{ fact: LifeFact.BIRTH, label: 'Born', place, ...changes }], ...proven };
}

function bornInEach(...places: ReadonlyArray<string>): Partial<Person> {
  return {
    places: places.map((place) => ({ fact: LifeFact.BIRTH, label: 'Born', place })),
    ...proven,
  };
}

function originsWith(
  changes: Readonly<Record<string, Partial<Person>>>,
  rootId = 'child',
): AncestorOrigins {
  setFamily(familyWith({ child: proven, father: proven, ...changes }));
  return ancestorOrigins(rootId);
}

function sharesInside(origins: AncestorOrigins, key: string): Readonly<Record<string, number>> {
  return sharesOf(findOrigin(origins, key)?.places ?? []);
}

function sharesOf(places: ReadonlyArray<OriginPlace>): Readonly<Record<string, number>> {
  return Object.fromEntries(places.map(({ key, share }) => [key, share]));
}

function totalOf({ countries, reserved, unknown }: AncestorOrigins): number {
  return totalShare([...countries, reserved, unknown]);
}

beforeEach(() => {
  viewState.confirmations = [LinkLevel.DOCUMENT, LinkLevel.FAMILY];
});

test('weighs each line by its generation and keeps what nobody knows apart', () => {
  const origins = originsWith({
    grandfather: bornIn('Porto, Portugal'),
    grandmother: bornIn('Recife, PE, Brasil'),
  });
  expect(sharesOf(origins.countries)).toStrictEqual({ brasil: QUARTER, portugal: QUARTER });
  expect(origins.unknown.share).toBe(HALF);
  expect(origins.unknown.people.map(({ clue, id }) => [clue, id])).toStrictEqual([
    [OriginClue.NONE, 'mother'],
  ]);
  expect(totalOf(origins)).toBe(WHOLE);
});

test('puts cities inside states and states inside countries', () => {
  const origins = originsWith({
    grandfather: bornIn('Centro, Recife, PE, Brasil'),
    grandmother: bornIn('Pernambuco, Brasil'),
    mother: bornIn('Campinas, SP, Brasil'),
  });
  expect(sharesInside(origins, 'brasil')).toStrictEqual({
    'brasil,pernambuco': HALF,
    'brasil,sao-paulo': HALF,
  });
  const state = findOrigin(origins, 'brasil,pernambuco');
  expect(sharesInside(origins, 'brasil,pernambuco')).toStrictEqual({
    'brasil,pernambuco,recife': QUARTER,
  });
  expect(state?.people.map(({ id }) => id)).toStrictEqual(['grandmother']);
});

test('takes the birthplace of the child only when the last person has none', () => {
  const origins = originsWith({
    father: bornIn('Porto, Portugal'),
    grandfather: bornIn('Madrid, Espanha'),
  });
  expect(sharesOf(origins.countries)).toStrictEqual({ espanha: QUARTER, portugal: QUARTER });
  const porto = findOrigin(origins, 'portugal,porto');
  expect(porto?.people).toStrictEqual([
    { childId: 'father', clue: OriginClue.CHILD, id: 'grandmother', share: QUARTER },
  ]);
});

test('never goes further down than one child', () => {
  const origins = originsWith({ child: bornIn('Porto, Portugal') });
  expect(sharesOf(origins.countries)).toStrictEqual({ portugal: HALF });
  expect(origins.unknown.people.map(({ id }) => id)).toStrictEqual(['grandfather', 'grandmother']);
});

test('counts a probable parent and a probable place only when the filter allows them', () => {
  const changes = {
    father: { ...bornIn('Porto, Portugal'), proof: Proof.PROBABLE },
    grandfather: bornIn('Madrid, Espanha', { isProbable: true }),
    grandmother: bornIn('Recife, PE, Brasil'),
  };
  expect(sharesOf(originsWith(changes).countries)).toStrictEqual({ portugal: HALF });
  viewState.confirmations = Object.values(LinkLevel);
  expect(sharesOf(originsWith(changes).countries)).toStrictEqual({
    brasil: QUARTER,
    espanha: QUARTER,
  });
});

test('ignores a probable place on a line that is certain', () => {
  const origins = originsWith({ mother: bornIn('Porto, Portugal', { isProbable: true }) });
  expect(origins.countries).toHaveLength(0);
  expect(origins.unknown.share).toBe(WHOLE);
});

test('counts on both lines who is an ancestor twice, and lists them once', () => {
  const origins = originsWith({
    grandfather: bornIn('Porto, Portugal'),
    mother: { ...proven, father: 'grandfather' },
  });
  expect(findOrigin(origins, 'portugal,porto')?.people).toStrictEqual([
    { childId: null, clue: OriginClue.BIRTH, id: 'grandfather', share: HALF },
  ]);
  expect(totalOf(origins)).toBe(WHOLE);
});

test('follows the person at the base of the tree', () => {
  const origins = originsWith({ grandfather: bornIn('Porto, Portugal') }, 'father');
  expect(sharesOf(origins.countries)).toStrictEqual({ portugal: HALF });
});

test('says nothing about the origin of someone without known parents', () => {
  const origins = originsWith({ grandfather: bornIn('Porto, Portugal') }, 'grandfather');
  expect(origins.countries).toHaveLength(0);
  expect(origins.unknown.share).toBe(WHOLE);
});

test('keeps only what two records of a birth agree on', () => {
  const origins = originsWith({ mother: bornInEach('Recife, PE, Brasil', 'Olinda, PE, Brasil') });
  expect(findOrigin(origins, 'brasil,pernambuco')?.people.map(({ id }) => id)).toStrictEqual([
    'mother',
  ]);
  const agreeing = originsWith({ mother: bornInEach('Pernambuco, Brasil', 'Recife, PE, Brasil') });
  expect(findOrigin(agreeing, 'brasil,pernambuco,recife')?.share).toBe(HALF);
});

test('takes the baptism when no record tells the birth, and never a home', () => {
  const baptized = originsWith({ mother: bornIn('Porto, Portugal', { fact: LifeFact.BAPTISM }) });
  expect(findOrigin(baptized, 'portugal,porto')?.people.map(({ clue }) => clue)).toStrictEqual([
    OriginClue.BAPTISM,
  ]);
  const home = { ...proven, places: [{ label: 'Lived in', place: 'Porto, Portugal' }] };
  expect(originsWith({ mother: home }).countries).toHaveLength(0);
});

test('keeps a line that ends in someone alive closed to a guest', () => {
  setFamily({
    ...familyWith({
      child: proven,
      father: proven,
      grandfather: bornIn('Porto, Portugal'),
      mother: bornIn('Madrid, Espanha'),
    }),
    isGuest: true,
  });
  const origins = ancestorOrigins('child');
  expect(sharesOf(origins.countries)).toStrictEqual({ portugal: QUARTER });
  expect(origins.reserved.share).toBe(HALF + QUARTER);
  expect(origins.unknown.share).toBe(0);
});

test('finds no place for an unknown key', () => {
  const origins = originsWith({});
  expect(findOrigin(origins, 'nowhere')).toBeNull();
  expect(findOrigin(origins, '')).toBeNull();
  expect(findOrigin(origins, UNKNOWN_KEY)?.share).toBe(WHOLE);
});
