import { expect, test } from 'vitest';
import type { PersonPlace } from '#source/client/family/family-types';
import { birthOrigin } from '#source/client/family/birth-origin';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { Country } from '#source/client/texts/origin-texts';
import { familyWithPerson } from '#tests/support/scene-family';
import { twinFamily } from '#tests/support/twin-family';

const LABEL = 'Naturalidade';

function originWith(places: ReadonlyArray<PersonPlace>): ReturnType<typeof birthOrigin> {
  setFamily(familyWithPerson('father', { places }));
  return birthOrigin(personOf('father'));
}

test('reads the country and the state of a birth', () => {
  const places = [{ fact: LifeFact.BIRTH, label: LABEL, place: 'Areia, PB, Brasil' }];
  expect(originWith(places)).toStrictEqual({
    country: Country.BRAZIL,
    isProbable: false,
    state: 'PB',
  });
});

test('reads a state written in full and a country without states', () => {
  const inFull = [{ fact: LifeFact.BIRTH, label: LABEL, place: 'Paraíba, Brasil' }];
  const foreignPlaces = [{ fact: LifeFact.BIRTH, label: LABEL, place: 'Porto, Portugal' }];
  expect(originWith(inFull)?.state).toBe('PB');
  expect(originWith(foreignPlaces)).toStrictEqual({
    country: Country.PORTUGAL,
    isProbable: false,
    state: null,
  });
});

test('takes a state of origin that is not a birth', () =>
  expect(originWith([{ label: 'Estado de origem', place: 'Paraíba, Brasil' }])?.state).toBe('PB'));

test('calls the origin probable when the birth is probable or only the baptism is known', () => {
  const birth = { fact: LifeFact.BIRTH, isProbable: true, label: LABEL, place: 'Porto, Portugal' };
  const baptism = { fact: LifeFact.BAPTISM, label: 'Batismo', place: 'Areia, PB, Brasil' };
  expect(originWith([birth])?.isProbable).toBe(true);
  expect(originWith([baptism])?.isProbable).toBe(true);
  expect(originWith([birth, baptism])?.country).toBe(Country.PORTUGAL);
});

test('says nothing when the places do not tell the origin', () => {
  const death = { fact: LifeFact.DEATH, label: 'Óbito', place: 'Areia, PB, Brasil' };
  const unknown = { fact: LifeFact.BIRTH, label: LABEL, place: 'Atlântida' };
  expect(originWith([])).toBeNull();
  expect(originWith([death])).toBeNull();
  expect(originWith([unknown])).toBeNull();
});

test('keeps only what two births agree on', () => {
  const north = { fact: LifeFact.BIRTH, label: LABEL, place: 'Areia, PB, Brasil' };
  const south = { fact: LifeFact.BIRTH, label: LABEL, place: 'Lapa, PR, Brasil' };
  const abroad = { fact: LifeFact.BIRTH, label: LABEL, place: 'Porto, Portugal' };
  expect(originWith([north, south])).toStrictEqual({
    country: Country.BRAZIL,
    isProbable: false,
    state: null,
  });
  expect(originWith([north, abroad])).toBeNull();
});

test('takes the birthplace of a twin as certain', () => {
  const baptism = { fact: LifeFact.BAPTISM, label: 'Batismo', place: 'Areia, PB, Brasil' };
  setFamily(twinFamily({ child: { places: [baptism] } }));
  const origin = { country: Country.BRAZIL, isProbable: false, state: 'PB' };
  expect(birthOrigin(personOf('child'))).toStrictEqual(origin);
  const own = { fact: LifeFact.BIRTH, label: LABEL, place: 'Porto, Portugal' };
  setFamily(twinFamily({ child: { places: [own] } }));
  expect(birthOrigin(personOf('child'))?.country).toBe(Country.PORTUGAL);
});
