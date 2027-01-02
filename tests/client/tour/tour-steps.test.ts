import { expect, test } from 'vitest';
import type { TourStep } from '#source/client/tour/tour-steps';
import { viewState } from '#source/client/app/view-state';
import { tourTexts } from '#source/client/texts/tour-texts';
import { tourSteps } from '#source/client/tour/tour-steps';
import { watchSuggestionOpening } from '#tests/client/app/fakes/suggestion-opening';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

const button = { bottom: 580, height: 40, left: 20, right: 120, top: 540, width: 100 };
const guestFamily = { ...sceneFamily, isGuest: true };

function madeSteps(): ReadonlyArray<TourStep> {
  return tourSteps().map((makeStep) => makeStep());
}

test('shows the visitor, a relative, and where to suggest', () => {
  openWholePage();
  const opening = watchSuggestionOpening();
  const [own, sheet, suggest] = madeSteps();
  expect(own?.title).toBe(tourTexts.own.title);
  expect(own?.target()).not.toBeNull();
  expect(sheet).toMatchObject({ next: tourTexts.openSheet, title: tourTexts.sheet.title });
  expect(suggest).toMatchObject({ next: tourTexts.finish, title: tourTexts.suggest.title });
  expect(suggest?.target()).toBeNull();
  sheet?.onNext?.();
  expect(viewState.selectedId).not.toBeNull();
  controlOf('person-panel').innerHTML = '<button data-part="suggest-from-panel"></button>';
  controlLike({ part: 'suggest-from-panel' }).bounds = button;
  expect(suggest?.target()).not.toBeNull();
  suggest?.onTouch?.();
  expect(opening).toHaveBeenCalledOnce();
});

test('starts at the search when the tree is not of the visitor', () => {
  openWholePage({ family: guestFamily });
  controlOf('search-button').bounds = button;
  const titles = madeSteps().map(({ title }) => title);
  expect(titles).toStrictEqual([tourTexts.search.title, tourTexts.sheet.title]);
});

test('has only the person for a guest without a search on the screen', () => {
  openWholePage({ family: guestFamily });
  const titles = madeSteps().map(({ title }) => title);
  expect(titles).toStrictEqual([tourTexts.sheet.title]);
});
