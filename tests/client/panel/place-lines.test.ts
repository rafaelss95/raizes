import { expect, test } from 'vitest';
import type { PersonPlace } from '#source/client/family/family-types';
import type { ShownPlace } from '#source/client/panel/place-lines';
import { LifeFact } from '#source/client/family/family-types';
import { placeSets } from '#source/client/panel/place-lines';

const lived = ['Areia, PB, Brasil', 'Olinda, PE, Brasil'].map((place) => ({
  label: 'Onde morou',
  place,
}));
const home = { label: 'Residência', place: 'Natal, RN, Brasil' };

function placeText({ kind, name, note }: ShownPlace): string {
  return `${kind == null ? '' : `${kind}: `}${name}${note}`;
}

function textOf(places: ReadonlyArray<PersonPlace>, label: string): string {
  return placeSets(places, label)
    .map((set) => {
      const texts = set.places.map((place) => placeText(place)).join(' ');
      return set.label == null ? texts : `${set.label}: ${texts}`;
    })
    .join(' ');
}

test('says once the label that several places share, and keeps the others apart', () =>
  expect(textOf([home, ...lived], 'Locais')).toBe(
    'Residência: Natal/RN Onde morou: Areia/PB Olinda/PE',
  ));

test('leaves out the label that the line already has', () => {
  expect(textOf(lived, 'Onde morou')).toBe('Areia/PB Olinda/PE');
  expect(placeSets([], 'Locais')).toStrictEqual([]);
});

test('writes a probable state, and a state outside the facts', () => {
  const place = { isProbable: true, label: 'Estado de origem', place: 'Paraíba, Brasil' };
  expect(textOf([place], 'Locais')).toBe('Estado de origem: Paraíba (provável)');
  expect(textOf([{ ...place, fact: LifeFact.DEATH }], 'Estado de origem')).toBe(
    'Na Paraíba (provável, cidade não identificada)',
  );
});

test('writes a birthplace without its label, also when only the state is known', () => {
  const birth = { fact: LifeFact.BIRTH, label: 'Naturalidade', place: 'Paraíba, Brasil' };
  expect(textOf([birth], 'Nascimento')).toBe('Na Paraíba (cidade não identificada)');
  expect(textOf([{ ...birth, place: 'Areia, PB, Brasil' }], 'Nascimento')).toBe('Areia/PB');
  expect(textOf([{ ...birth, place: 'Vale, Brasil' }], 'Nascimento')).toBe('Vale, Brasil');
});
