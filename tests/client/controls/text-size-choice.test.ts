import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { TextSize } from '#source/client/page/text-size';
import { controlOf, pageRoot } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

function pressedSizes(): ReadonlyArray<string> {
  return Object.values(TextSize).filter(
    (size) => controlOf(`text-size-${size}`).getAttribute('aria-pressed') === 'true',
  );
}

test('starts with the normal size and stores nothing before a choice', () => {
  startSampleControls();
  expect(pressedSizes()).toStrictEqual([TextSize.NORMAL]);
  expect(storedText(StorageKey.TEXT_SIZE)).toBeNull();
});

test('changes the size of the text, remembers it, and draws the tree again', () => {
  const { render } = startSampleControls();
  controlOf('text-size-largest').click();
  expect(pageRoot().dataset.textSize).toBe(TextSize.LARGEST);
  expect(pressedSizes()).toStrictEqual([TextSize.LARGEST]);
  expect(storedText(StorageKey.TEXT_SIZE)).toBe(TextSize.LARGEST);
  expect(render).toHaveBeenCalledWith(true);
});
