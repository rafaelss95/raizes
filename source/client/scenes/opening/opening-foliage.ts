import type { CanvasBrush } from '#source/client/scenes/camera/canvas-frame';
import type {
  OpeningLeaf,
  OpeningScene,
  OpeningView,
  Painting,
  SceneBox,
  StageSpace,
} from '#source/client/scenes/opening/opening-types';
import { easeOutBack } from '#source/client/motion/easing';
import { canvasContext, newCanvas } from '#source/client/scenes/camera/canvas-frame';
import { leafStamp } from '#source/client/scenes/opening/leaf-stamp';
import { openingView } from '#source/client/scenes/opening/opening-view';
import { greatest, least } from '#source/domain/extremes';

const LEAF_GROWTH_IN_SECONDS = 0.75;
const LEAF_MARGIN_IN_PIXELS = 70;
const LEAF_OPACITY = 0.9;
const PICTURE_SHARPNESS = 1.4;
const pictures = new WeakMap<OpeningScene, CrownPicture>();

export function drawFoliage({ frame, scene, time, view }: Painting, stage: StageSpace): void {
  const { context, scale } = frame;
  if (scene.packedLeaves.length > 0) {
    drawPackedLeaves({ frame, scene, time, view }, stage);
  }
  context.globalAlpha = LEAF_OPACITY;
  for (const leaf of scene.leaves) {
    drawLeaf(frame, view, leaf, time);
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalAlpha = 1;
}

function drawLeaf(
  { context, scale }: LeafBrush,
  { placed, zoom }: OpeningView,
  leaf: OpeningLeaf,
  time: number,
): void {
  const size = easeOutBack((time - leaf.moment) / LEAF_GROWTH_IN_SECONDS) * leaf.size * zoom;
  if (time <= leaf.moment || size <= 0) {
    return;
  }
  const { x, y } = placed(leaf);
  const angle = leaf.angle + Math.sin(time * 1.5 + leaf.phase) * 0.09;
  const cosine = scale * size * Math.cos(angle);
  const sine = scale * size * Math.sin(angle);
  context.setTransform(cosine, sine, -sine, cosine, scale * x, scale * y);
  context.drawImage(leafStamp(leaf.color), -1, -6, 18, 12);
}

function drawPackedLeaves({ frame, scene, time, view }: Painting, stage: StageSpace): void {
  const { context, scale } = frame;
  const picture = pictures.get(scene) ?? newPicture(scene, scale, stage);
  pictures.set(scene, picture);
  const { box, canvas, zoom } = picture;
  const brush = { context: canvasContext(canvas), scale: 1 };
  const still: OpeningView = {
    placed: ({ x, y }) => ({ x: (x - box.left) * zoom, y: (y - box.top) * zoom }),
    zoom,
  };
  let leaf = scene.packedLeaves[picture.leafCount];
  while (leaf != null && leaf.moment + LEAF_GROWTH_IN_SECONDS <= time) {
    drawLeaf(brush, still, leaf, time);
    picture.leafCount += 1;
    leaf = scene.packedLeaves[picture.leafCount];
  }
  const { x, y } = view.placed({ x: box.left, y: box.top });
  const reach = view.zoom / zoom;
  context.globalAlpha = LEAF_OPACITY;
  context.drawImage(canvas, x, y, canvas.width * reach, canvas.height * reach);
  for (let index = picture.leafCount; leaf != null && leaf.moment < time; index += 1) {
    drawLeaf(frame, view, leaf, time);
    leaf = scene.packedLeaves[index + 1];
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);
}

function newPicture(scene: OpeningScene, scale: number, stage: StageSpace): CrownPicture {
  const zoom = openingView(scene, scene.arrival, stage).zoom * scale * PICTURE_SHARPNESS;
  const left = least(scene.nodes.map(({ x }) => x)) - LEAF_MARGIN_IN_PIXELS;
  const right = greatest(scene.nodes.map(({ x }) => x)) + LEAF_MARGIN_IN_PIXELS;
  const top = least(scene.nodes.map(({ y }) => y)) - LEAF_MARGIN_IN_PIXELS;
  const box = { bottom: LEAF_MARGIN_IN_PIXELS, left, right, top };
  const canvas = newCanvas({
    height: Math.ceil((box.bottom - top) * zoom),
    width: Math.ceil((right - left) * zoom),
  });
  return { box, canvas, leafCount: 0, zoom };
}

type CrownPicture = { box: SceneBox; canvas: HTMLCanvasElement; leafCount: number; zoom: number };

type DrawingScale = { scale: number };

type LeafBrush = CanvasBrush & DrawingScale;
