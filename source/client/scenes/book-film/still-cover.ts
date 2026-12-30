import { poseAt } from '#source/client/scenes/book-film/book-film';
import { drawBook } from '#source/client/scenes/book-film/book-volume';
import { brandTree } from '#source/client/scenes/book-film/brand-tree';
import { CoverFace } from '#source/client/scenes/book-film/cover-face';
import { canvasSize, drawingScale, sizedFrame } from '#source/client/scenes/camera/canvas-frame';

export function drawStillCover(canvas: HTMLCanvasElement, titleLines: ReadonlyArray<string>): void {
  const { fontFamily } = getComputedStyle(canvas);
  const size = canvasSize(canvas);
  const scale = drawingScale(3);
  const cover = new CoverFace({ fontFamily, scale, titleLines }, brandTree());
  cover.draw(0);
  const { context } = sizedFrame(canvas, size, scale);
  context.clearRect(0, 0, size.width, size.height);
  const { sheet } = cover;
  const art = { cover: sheet, left: sheet, right: sheet };
  drawBook({ context, pose: poseAt(size, 0, 0), size }, art);
}
