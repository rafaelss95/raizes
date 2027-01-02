import { expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { brandDrawing } from '#source/client/design-system/brand-drawing';
import { drawnShareCard } from '#source/client/scenes/share/share-card';
import { ancestorsSentence } from '#source/client/texts/share-texts';
import { MissingElementError } from '#source/errors/missing-element-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { familyWithPerson } from '#tests/support/scene-family';

const ANCESTOR_COUNT = 4;
const COUNT_SENTENCE = ancestorsSentence(ANCESTOR_COUNT, 'Ana Clara');

function cardTexts(id: string): ReadonlyArray<string> {
  return textsOn(drawnCanvas(id));
}

function drawnCanvas(id: string): FakeCanvas {
  const { canvas } = drawnShareCard(id);
  if (!(canvas instanceof FakeCanvas)) {
    throw new MissingElementError('canvas');
  }
  return canvas;
}

test('writes the count and the sentence over the picture', () => {
  openWholePage();
  setViewer(null);
  expect(cardTexts('child')).toStrictEqual([String(ANCESTOR_COUNT), COUNT_SENTENCE]);
  const { sentence } = drawnShareCard('child');
  expect(sentence).toBe(`${String(ANCESTOR_COUNT)} ${COUNT_SENTENCE}`);
});

test('counts once an ancestor of both sides', () => {
  const changes = { father: 'grandfather', mother: 'grandmother' };
  openWholePage({ family: familyWithPerson('mother', changes) });
  setViewer(null);
  expect(cardTexts('child')).toContain('4');
});

test('writes only the sentence for who has no known ancestor', () => {
  openWholePage();
  expect(cardTexts('companion')).toStrictEqual([ancestorsSentence(0, 'Fabio')]);
});

test('paints the logo over the picture, in the colors of the card', () => {
  openWholePage();
  const { foliage, trunk, wordmark } = brandDrawing;
  const fills = drawnCanvas('companion').calls.filter(({ name }) => name === 'fill');
  expect(fills).toHaveLength([trunk, wordmark, foliage].flat().length);
});
