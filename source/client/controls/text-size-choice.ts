import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { pageAction } from '#source/client/app/page-actions';
import { elementOf } from '#source/client/page/dom';
import { measureTextScale } from '#source/client/page/text-scale';
import { TextSize } from '#source/client/page/text-size';

const DEFAULT_SIZE: string = TextSize.NORMAL;

export function startTextSizeChoice(): void {
  measureTextScale();
  addEventListener('resize', measureTextScale);
  for (const size of Object.values(TextSize)) {
    sizeButton(size).addEventListener('click', () => {
      chooseSize(size);
    });
  }
  markChosenSize();
}

function chooseSize(size: TextSize): void {
  document.documentElement.dataset.textSize = size;
  storeText(StorageKey.TEXT_SIZE, size);
  measureTextScale();
  markChosenSize();
  dispatchEvent(new Event('resize'));
  pageAction('render')(true);
}

function markChosenSize(): void {
  const chosen = document.documentElement.dataset.textSize ?? DEFAULT_SIZE;
  for (const size of Object.values(TextSize)) {
    sizeButton(size).setAttribute('aria-pressed', String([chosen].includes(size)));
  }
}

function sizeButton(size: TextSize): HTMLElement {
  return elementOf(`text-size-${size}`, HTMLElement);
}
