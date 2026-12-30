import { expect, test } from 'vitest';
import { viewCopy } from '#source/client/texts/view-texts';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { showView } from '#source/client/tree/viewport';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWithPerson } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

function bandTexts(): ReadonlyArray<string> {
  return controlsMatching('.generation-label').map(({ textContent }) => textContent.trim());
}

function rowLevels(): ReadonlyArray<number> {
  const placedPeople = currentCanopy()?.placedPeople ?? [];
  return placedPeople.flatMap(({ isLeaf, level }) => (isLeaf ? [] : [level]));
}

test('names each generation with the years of its births', () => {
  openWholePage({ family: familyWithPerson('grandmother', { baptism: '05/06/1934' }) });
  const [grandparents, parents, own] = bandTexts();
  expect(grandparents).toBe('Avós1930 a 1934');
  expect(parents).toBe('Pais');
  expect(own).toContain('2001');
});

test('writes one year once', () => {
  openWholePage();
  const [grandparents] = bandTexts();
  expect(grandparents).toBe('Avós1930');
});

test('names the generations below the start person', () => {
  openWholePage({ search: '?start=grandfather' });
  expect(bandTexts()).toContain(viewCopy.descendantGeneration(1)?.link);
});

test('counts the people of a group in the generation of their row', () => {
  openWholePage({ family: wideFamily, search: '?reach=complete' });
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
  expect(labels.classList.contains('distant')).toBe(true);
  expect(labels.classList.contains('still')).toBe(false);
});
