import { expect, test } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { LifeFact } from '#source/client/family/family-types';
import { stateNames } from '#source/client/texts/map-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';

function flagOfFather(place: string, isProbable: boolean, view: string): FakeElement {
  const places = [{ fact: LifeFact.BIRTH, isProbable, label: 'Naturalidade', place }];
  openWholePage({ family: familyWithPerson('father', { places }), search: `?view=${view}` });
  return controlMatching('[data-element="world"] [data-id="father"] .card-flag');
}

function pictureOn(flag: FakeElement): string | null | undefined {
  return flag.querySelector('img')?.getAttribute('src');
}

test.each(['canopy', 'lines'])('puts the flag and the state on a card of the %s', (view) => {
  const flag = flagOfFather('Areia, PB, Brasil', false, view);
  expect(flag.textContent).toBe('PB');
  expect(flag.getAttribute('title')).toBe('Origem: Paraíba, Brasil');
  expect(flag.classList.contains('probable')).toBe(false);
  expect(
    controlMatching('[data-element="world"] [data-id="father"]').getAttribute('aria-label'),
  ).toContain('Origem: Paraíba, Brasil');
});

test('sets a probable origin apart', () => {
  const flag = flagOfFather('Porto, Portugal', true, 'canopy');
  expect(flag.classList.contains('probable')).toBe(true);
  expect(flag.getAttribute('title')).toBe('Origem: Portugal (provável)');
  expect(flag.textContent).toBe('');
});

test('leaves out the flag of who has no known origin', () => {
  openWholePage();
  expect(controlsMatching('[data-element="world"] .card-flag')).toHaveLength(0);
});

test.each(['BA', 'MG', 'PR', 'SE', 'SP'])(
  'draws the flag of %s in place of the one of Brazil',
  (state) => {
    const brazil = pictureOn(flagOfFather('Brasil', false, 'canopy'));
    const flag = pictureOn(flagOfFather(`Areia, ${state}, Brasil`, false, 'canopy'));
    expect(flag).not.toBe(brazil);
    expect(flag).not.toBe(pictureOn(flagOfFather('Areia, PB, Brasil', false, 'canopy')));
  },
);

test('names in the legend each state and country of the tree', () => {
  flagOfFather('Areia, SP, Brasil', true, 'canopy');
  const legend = controlOf('legend-origins');
  expect(legend.textContent).toBe(stateNames.get('SP'));
  expect(legend.querySelectorAll('img')).toHaveLength(1);
});
