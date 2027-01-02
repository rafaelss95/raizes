import { expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { Proof } from '#source/client/family/family-types';
import { viewCopy } from '#source/client/texts/view-texts';
import { isGrouped } from '#source/client/tree/canopy-items';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { generationColumnWidth } from '#source/client/tree/generation-bands';
import { showView } from '#source/client/tree/viewport';
import { openWholePage, tap } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

function bandTexts(): ReadonlyArray<string> {
  return controlsLike({ part: 'generation-label' }).map(({ textContent }) => textContent.trim());
}

function rowLevels(): ReadonlyArray<number> {
  const placedPeople = currentCanopy()?.placedPeople ?? [];
  return placedPeople.flatMap((placed) => (isGrouped(placed) ? [] : [placed.level]));
}

test('names each generation with the years of its births', () => {
  openWholePage({ family: familyWithPerson('grandmother', { baptism: '05/06/1934' }) });
  const [grandparents, parents, own] = bandTexts();
  expect(grandparents).toContain('Avós 1930 a 1934');
  expect(parents).toContain('Pais');
  expect(own).toContain('2001');
});

test('writes one year once', () => {
  openWholePage();
  const [grandparents] = bandTexts();
  expect(grandparents).toBe('Avós 19300%');
});

test('names the generations below the start person', () => {
  openWholePage({ search: '?start=grandfather' });
  expect(bandTexts()).toContain(viewCopy.descendantGeneration(1).link);
});

test('counts the people of a group in the generation of their row', () => {
  openWholePage({ family: wideFamily, search: '?reach=complete&branches=duna' });
  expect(bandTexts()).toHaveLength(new Set(rowLevels()).size);
});

test('follows the tree and names fewer generations from afar', () => {
  openWholePage();
  showView({ scale: 1, ...placeAt(10, 30) }, false);
  const labels = controlOf('generation-labels');
  expect(labels.style.transform).toBe('translateY(30px)');
  expect(labels.style['--view-scale']).toBe('1');
  expect(labels.classList.contains('dense')).toBe(false);
  expect(labels.classList.contains('still')).toBe(true);
  showView({ scale: 0.05, ...placeAt(10, 30) }, true);
  expect(labels.classList.contains('dense')).toBe(true);
  expect(labels.classList.contains('still')).toBe(false);
});

test('keeps the names in a column of their own and the years for a close look', () => {
  openWholePage();
  const { classList, style } = controlOf('generation-labels');
  showView({ scale: 1, ...placeAt(10, 30) }, false);
  expect(classList.contains('upright')).toBe(true);
  expect(classList.contains('with-years')).toBe(true);
  expect(style['--column-width']).toBe(String(generationColumnWidth(1)));
  showView({ scale: 0.2, ...placeAt(10, 30) }, false);
  expect(classList.contains('upright')).toBe(false);
  expect(classList.contains('with-years')).toBe(false);
  expect(style['--column-width']).toBe(String(generationColumnWidth(0.2)));
  expect(controlOf('minimap').style['--column-width']).toBe(style['--column-width']);
  expect(generationColumnWidth(0.2)).toBeGreaterThan(generationColumnWidth(1));
});

test('writes how much of each generation has proof, and opens the window there', () => {
  const people = sceneFamily.people.map((person) => ({ ...person, proof: Proof.ORIGINAL }));
  openWholePage({ family: { ...sceneFamily, people } });
  const openProgress = vi.fn<(distance?: string) => void>();
  registerPageActions({ openProgress });
  const proofs = controlsLike({ part: 'generation-proof' });
  expect(proofs.map(({ textContent }) => textContent)).toStrictEqual(['50%', '100%']);
  tap(controlLike({ data: { progress: '2' } }));
  expect(openProgress).toHaveBeenCalledWith('2');
});

test('gives a guest no number for a generation with someone alive', () => {
  openWholePage({ family: { ...sceneFamily, isGuest: true } });
  expect(controlsLike({ part: 'generation-proof' })).toHaveLength(0);
});
