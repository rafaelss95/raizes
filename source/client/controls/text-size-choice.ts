import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { measureTextScale } from '#source/client/page/text-scale';
import { TextSize } from '#source/client/page/text-size';

export function chooseTextSize(size: TextSize): void {
  document.documentElement.dataset.textSize = size;
  storeText(StorageKey.TEXT_SIZE, size);
  measureTextScale();
  dispatchEvent(new Event('resize'));
  pageAction('render')(true);
}

export function chosenTextSize(): TextSize {
  const { textSize = '' } = document.documentElement.dataset;
  return Object.values(TextSize).find((size) => [textSize].includes(size)) ?? TextSize.NORMAL;
}
