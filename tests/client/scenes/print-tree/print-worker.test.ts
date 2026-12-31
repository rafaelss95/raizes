import { beforeEach, expect, test, vi } from 'vitest';
import type { PrintAnswer } from '#source/client/scenes/print-tree/print-file';
import { sampleSheet } from '#tests/client/scenes/fakes/sample-sheet';

const page = new EventTarget();
const postMessage = vi.fn<(answer: PrintAnswer, options: StructuredSerializeOptions) => void>();

vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
vi.stubGlobal('postMessage', postMessage);
await import('#source/client/scenes/print-tree/print-worker');

async function ask(sheet: unknown): Promise<PrintAnswer | null> {
  const data = { paperWidth: 420, sheet, title: 'Sample tree' };
  page.dispatchEvent(new MessageEvent('message', { data }));
  await vi.waitFor(() => {
    expect(postMessage).toHaveBeenCalledOnce();
  });
  const [answer = null] = postMessage.mock.lastCall ?? [];
  return answer;
}

beforeEach(() => {
  postMessage.mockClear();
});

test('answers with the file', async () => {
  const answer = await ask(sampleSheet);
  expect(new TextDecoder().decode(answer?.bytes?.slice(0, 5))).toBe('%PDF-');
});

test('answers with nothing when the file cannot be written', async () => {
  await expect(ask(null)).resolves.toStrictEqual({ bytes: null });
});
