import { expect, test, vi } from 'vitest';
import type { ReadingProgress } from '#source/client/scenes/documents/reading-progress';
import { ProgressNews, readingProgress } from '#source/client/scenes/documents/reading-progress';
import { buildReadingScript, lineStep } from '#source/client/scenes/documents/reading-script';
import { sampleDocument } from '#tests/support/scene-family';

const script = buildReadingScript(sampleDocument, { height: 600, width: 1000 });

test('tells the line being read and the ones already read', () => {
  expect(readingProgress(script, 0, 0)).toStrictEqual({
    isFinished: false,
    readCount: 0,
    readingIndex: null,
    sheetIndex: 0,
  });
  const second = lineStep(script, { lineIndex: 1, passageIndex: 0 });
  expect.assert(second != null);
  const middle = (second.startTime + second.endTime) / 2;
  expect(readingProgress(script, middle, 0)).toMatchObject({
    readCount: 2,
    readingIndex: 1,
  });
  expect(readingProgress(script, script.total, 1)).toStrictEqual({
    isFinished: true,
    readCount: sampleDocument.passages.flatMap(({ lines }) => lines).length,
    readingIndex: null,
    sheetIndex: 1,
  });
});

test('tells only what changed since the last frame', () => {
  const onChange = vi.fn<(progress: ReadingProgress) => void>();
  const news = new ProgressNews(onChange);
  const start = readingProgress(script, 0, 0);
  news.tell(start);
  news.tell(readingProgress(script, 0.1, 0));
  expect(onChange).toHaveBeenCalledExactlyOnceWith(start);
  news.tell(readingProgress(script, 0, 1));
  expect(onChange).toHaveBeenCalledTimes(2);
  news.forget();
  news.tell(readingProgress(script, 0, 1));
  expect(onChange).toHaveBeenCalledTimes(3);
});
