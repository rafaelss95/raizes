import { expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { drawnShareCard } from '#source/client/scenes/share/share-card';
import { ancestorsSentence } from '#source/client/texts/share-texts';
import { MissingElementError } from '#source/errors/missing-element-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike } from '#tests/client/controls/fakes/controls-page';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { familyWithPerson } from '#tests/support/scene-family';

async function cardTexts(id: string): Promise<ReadonlyArray<string>> {
  const { canvas } = await drawnShareCard(id);
  if (!(canvas instanceof FakeCanvas)) {
    throw new MissingElementError('canvas');
  }
  return textsOn(canvas);
}

test('writes the count and the sentence over the picture', async () => {
  openWholePage();
  setViewer(null);
  await expect(cardTexts('child')).resolves.toStrictEqual(['4', ancestorsSentence(4, 'Ana Clara')]);
  const { sentence } = await drawnShareCard('child');
  expect(sentence).toBe(`4 ${ancestorsSentence(4, 'Ana Clara')}`);
});

test('counts once an ancestor of both sides', async () => {
  const changes = { father: 'grandfather', mother: 'grandmother' };
  openWholePage({ family: familyWithPerson('mother', changes) });
  setViewer(null);
  await expect(cardTexts('child')).resolves.toContain('4');
});

test('writes only the sentence for who has no known ancestor', async () => {
  openWholePage();
  await expect(cardTexts('companion')).resolves.toStrictEqual([ancestorsSentence(0, 'Fabio')]);
});

test('draws the card without a logo that the page does not have', async () => {
  openWholePage();
  const logo = controlLike({ data: { element: 'header-logo' } });
  logo.parent?.children.splice(logo.parent.children.indexOf(logo), 1);
  await expect(cardTexts('companion')).resolves.toHaveLength(1);
});
