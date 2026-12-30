import { expect, test } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { LifeFact } from '#source/client/family/family-types';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlMatching, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';

function flagOfFather(place: string, isProbable: boolean, view: string): FakeElement {
  const places = [{ fact: LifeFact.BIRTH, isProbable, label: 'Naturalidade', place }];
  openWholePage({ family: familyWithPerson('father', { places }), search: `?view=${view}` });
  return controlMatching('[data-element="world"] [data-id="father"] .card-flag');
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
