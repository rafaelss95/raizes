import { expect, test, vi } from 'vitest';
import { drawFirstMessage } from '#source/client/app/first-message';
import { startParts } from '#source/client/app/lazy-parts';
import { messages } from '#source/client/app/surface-parts';
import { startDrawnMessages } from '#source/client/controls/drawn-messages';
import { showHint } from '#source/client/controls/messages';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

test('draws the messages as soon as there is one, without waiting for the other parts', async () => {
  startSampleControls();
  startParts([messages], vi.fn<() => void>());
  drawFirstMessage();
  expect(startDrawnMessages).not.toHaveBeenCalled();
  showHint();
  await vi.waitFor(() => expect(startDrawnMessages).toHaveBeenCalledOnce());
});
