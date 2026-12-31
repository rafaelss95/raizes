import { afterEach, expect, test, vi } from 'vitest';
import { TextSize } from '#source/client/page/text-size';
import { TEXT_SIZE_START } from '#source/client/page/text-size-start';

const USUAL_PIXELS = 16;
const started = { count: 0 };

async function startedSize({ devicePixels, stored }: Device): Promise<string | undefined> {
  const dataset: SizeData = {};
  const style = { font: '' };
  vi.stubGlobal('document', { documentElement: { dataset, style } });
  vi.stubGlobal('getComputedStyle', () => ({
    fontSize: `${String(style.font.length === 0 ? USUAL_PIXELS : devicePixels)}px`,
  }));
  vi.stubGlobal('localStorage', { getItem: () => stored });
  started.count += 1;
  const script = encodeURIComponent(`${TEXT_SIZE_START}export const run = ${started.count};`);
  await import(`data:text/javascript,${script}`);
  expect(style.font).toBe('');
  return dataset.textSize;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each([
  { devicePixels: 14, size: TextSize.NORMAL },
  { devicePixels: 17, size: TextSize.NORMAL },
  { devicePixels: 19, size: TextSize.LARGE },
  { devicePixels: 21, size: TextSize.LARGEST },
  { devicePixels: 53, size: TextSize.LARGEST },
])('follows a device text of $devicePixels pixels', async ({ devicePixels, size }) => {
  await expect(startedSize({ devicePixels, stored: null })).resolves.toBe(size);
});

test('keeps the stored choice over the size of the device', async () => {
  const size = await startedSize({ devicePixels: 53, stored: TextSize.NORMAL });
  expect(size).toBe(TextSize.NORMAL);
});

test('ignores a stored size that does not exist', async () => {
  const size = await startedSize({ devicePixels: 19, stored: 'huge' });
  expect(size).toBe(TextSize.LARGE);
});

type Device = { devicePixels: number; stored: string | null };

type SizeData = { textSize?: string };
