import { viewportElement } from '#source/client/page/areas';

const size: ViewSize = { height: 0, width: 0 };

export function readViewSize(): void {
  const { height, width } = viewportElement().getBoundingClientRect();
  Object.assign(size, { height, width });
}

export function viewSize(): ViewSize {
  return size;
}

type ViewSize = { height: number; width: number };
