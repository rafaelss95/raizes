import { Fragment } from 'react';
import { showIn } from '#source/client/app/react-root';
import { readingPane } from '#source/client/page/areas';
import { askForViewDrawings } from '#source/client/views/view-drawings';

const shown = { drawingCount: 0, id: '' };

export function drawPortrait(id: string): void {
  shown.drawingCount += 1;
  shown.id = id;
  draw(false);
}

export function enterPortrait(milliseconds: number): void {
  const { drawingCount } = shown;
  draw(true);
  setTimeout(() => {
    if (shown.drawingCount === drawingCount) {
      draw(false);
    }
  }, milliseconds);
}

export function forgetPortrait(): void {
  shown.drawingCount += 1;
}

function draw(isEntering: boolean): void {
  const { drawingCount, id } = shown;
  const portrait = askForViewDrawings()?.portrait({ id, isEntering });
  showIn(readingPane(), <Fragment key={drawingCount}>{portrait}</Fragment>);
}
