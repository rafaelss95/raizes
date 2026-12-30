import type { Point } from '#source/client/motion/curves';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import type { ScreenSize } from '#source/client/scenes/camera/camera';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { mix } from '#source/client/scenes/book-film/sheets';

const EDGE_STEPS = 12;
const EDGE_LINES = 5;
export const bookPage = { arch: 7, depth: 8, eye: 640, height: 250, margin: 3.5, width: 172 };
const colors = {
  board: '#4a2612',
  boardEdge: '#26120a',
  edge: '#d3b680',
  edgeLine: '#8a6a3b',
  edgeSide: '#b89a65',
};
const LEAF_CURL = 30;
const stripCounts = { cover: 56, leaf: 26, page: 20 };
const tabSize = { height: 23, reach: 11, step: 31, top: 214 };

export function drawBook(stage: BookStage, art: BookArt): void {
  const { openness } = stage.pose;
  drawShadow(stage);
  drawHalf(stage, rightSurface(stage));
  drawPicture(stage, art.right, {
    count: stripCounts.page,
    shadeAt: (across) => foldShade(across) + 0.25 * (1 - smoothStep(openness * 1.6)),
    surface: pageSurface(rightSurface(stage)),
  });
  const surface = leftSurface(stage);
  if (openness < 0.5) {
    drawEdges(stage, surface);
    drawPicture(stage, art.cover, {
      count: stripCounts.cover,
      shadeAt: (across) => 0.3 * Math.exp(-across * 22) + openness * 0.5,
      surface: coverSurface(surface),
    });
    return;
  }
  drawHalf(stage, surface);
  drawPicture(stage, art.left, {
    count: stripCounts.page,
    shadeAt: (across) => foldShade(1 - across) + 0.35 * (1 - smoothStep((openness - 0.5) * 2)),
    surface: (across, up) => pageSurface(surface)(1 - across, up),
  });
}

export function drawLeaf(stage: BookStage, { back, front, lag, turn }: BookLeaf): void {
  const surface = pageSurface(leafSurface(stage, turn, lag));
  const dimness = 0.3 * Math.sin(turn * Math.PI);
  drawPicture(stage, front, {
    count: stripCounts.leaf,
    isOneSided: true,
    shadeAt: (across) => foldShade(across) + dimness,
    surface,
  });
  drawPicture(stage, back, {
    count: stripCounts.leaf,
    isOneSided: true,
    shadeAt: (across) => foldShade(1 - across) + dimness,
    surface: (across, up) => surface(1 - across, up),
  });
}

export function drawTabs(stage: BookStage, tabs: ReadonlyArray<BookTab>): void {
  const surface = rightSurface(stage);
  for (const [index, { color, reach }] of tabs.entries()) {
    if (reach === 0) {
      continue;
    }
    const top = tabSize.top - index * tabSize.step;
    const low = top - tabSize.height;
    const side = bookPage.width + tabSize.reach * reach;
    const inner = [surface(bookPage.width, low, 0), surface(bookPage.width, top, 0)];
    const outer = [surface(side, top - 2, 0), surface(side, low + 2, 0)];
    fillShape(stage.context, [inner, outer].flat(), color);
  }
}

function archAt({ pose }: BookStage, distance: number): number {
  const share = distance / bookPage.width;
  const rise = (1 - Math.exp(-share * 9)) * (1 - 0.75 * share);
  return smoothStep((pose.openness - 0.55) / 0.45) * bookPage.arch * rise;
}

function coverSurface(surface: HalfSurface): PictureSurface {
  const width = bookPage.width + bookPage.margin;
  const top = bookPage.height + bookPage.margin;
  return (across, up) =>
    surface(across * width, mix(-bookPage.margin, top, up), bookPage.depth + 2);
}

function drawEdges({ context }: BookStage, surface: HalfSurface): void {
  const { depth, height, width } = bookPage;
  const steps = Array.from(
    { length: EDGE_STEPS + 1 },
    (_item, index) => (index / EDGE_STEPS) * width,
  );
  const near = (outward: number): ReadonlyArray<Point> =>
    steps.map((distance) => surface(distance, 0, outward));
  const front = near(0);
  const back = near(depth);
  const frontCorner = surface(width, height, 0);
  const backCorner = surface(width, height, depth);
  fillShape(context, [front, back.toReversed()].flat(), colors.edge);
  const outerSide = [surface(width, 0, 0), frontCorner, backCorner, surface(width, 0, depth)];
  fillShape(context, outerSide, colors.edgeSide);
  Object.assign(context, { lineWidth: 0.35, strokeStyle: colors.edgeLine });
  for (let line = 1; line < EDGE_LINES; line += 1) {
    const share = line / EDGE_LINES;
    context.beginPath();
    for (const [index, point] of front.entries()) {
      const other = back[index] ?? point;
      context.lineTo(mix(point.x, other.x, share), mix(point.y, other.y, share));
    }
    context.lineTo(
      mix(frontCorner.x, backCorner.x, share),
      mix(frontCorner.y, backCorner.y, share),
    );
    context.stroke();
  }
}

function drawHalf(stage: BookStage, surface: HalfSurface): void {
  const { context } = stage;
  const back = bookPage.depth + 0.6;
  const side = bookPage.width + bookPage.margin;
  const top = bookPage.height + bookPage.margin;
  const [low, corner] = [surface(0, -bookPage.margin, back), surface(side, -bookPage.margin, back)];
  const upper = [surface(side, top, back), surface(0, top, back)];
  const under = [surface(side, -bookPage.margin, back + 2), surface(0, -bookPage.margin, back + 2)];
  fillShape(context, [low, corner, upper].flat(), colors.board);
  fillShape(context, [low, corner, under].flat(), colors.boardEdge);
  drawEdges(stage, surface);
}

function drawPicture({ context }: BookStage, { canvas }: Sheet, look: PictureLook): void {
  const { count, isOneSided = false, shadeAt, surface } = look;
  const { height, width } = canvas;
  const strips = isOneSided ? count : stripCount(count, surface);
  const stripWidth = width / strips;
  for (let index = 0; index < strips; index += 1) {
    const start = index / strips;
    const end = (index + 1) / strips;
    const topLeft = surface(start, 1);
    const topRight = surface(end, 1);
    const lowLeft = surface(start, 0);
    const lowRight = surface(end, 0);
    const across = (topRight.x - topLeft.x + lowRight.x - lowLeft.x) / 2;
    if (isOneSided && across <= 0) {
      continue;
    }
    const slope = (topRight.y - topLeft.y + lowRight.y - lowLeft.y) / 2;
    const drawn = Math.min(width - index * stripWidth, stripWidth + overlap(across, stripWidth));
    context.save();
    context.transform(
      across / stripWidth,
      slope / stripWidth,
      (lowLeft.x - topLeft.x) / height,
      (lowLeft.y - topLeft.y) / height,
      topLeft.x,
      topLeft.y,
    );
    context.drawImage(canvas, index * stripWidth, 0, drawn, height, 0, 0, drawn, height);
    const shade = context.createLinearGradient(0, 0, stripWidth, 0);
    for (const [stop, place] of [start, end].entries()) {
      const strength = clamp(shadeAt(place));
      shade.addColorStop(stop, `rgb(30 16 4/${String(strength)})`);
    }
    Object.assign(context, { fillStyle: shade });
    context.fillRect(0, 0, drawn, height);
    context.restore();
  }
}

function drawShadow(stage: BookStage): void {
  const { context, pose } = stage;
  const back = -bookPage.depth - 2;
  const spread = -bookPage.width * smoothStep((pose.openness - 0.5) * 2);
  const left = placed(stage, { x: spread, y: -4, z: back });
  const right = placed(stage, { x: bookPage.width, y: -4, z: back });
  const top = placed(stage, { x: 0, y: bookPage.height, z: back });
  context.save();
  context.translate((left.x + right.x) / 2, mix(left.y, top.y, 0.25) + 3);
  context.scale((right.x - left.x) / 2 + 20, Math.max(16, (left.y - top.y) / 2 + 9));
  const shadow = context.createRadialGradient(0, 0, 0.45, 0, 0, 1);
  shadow.addColorStop(0, 'rgb(0 0 0/.8)');
  shadow.addColorStop(1, 'rgb(0 0 0/0)');
  context.fillStyle = shadow;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

function fillShape(
  context: CanvasRenderingContext2D,
  points: ReadonlyArray<Point>,
  color: string,
): void {
  context.beginPath();
  for (const { x, y } of points) {
    context.lineTo(x, y);
  }
  context.closePath();
  Object.assign(context, { fillStyle: color });
  context.fill();
}

function foldShade(across: number): number {
  return 0.42 * Math.exp(-across * 11) + 0.05 * across;
}

function leafSurface(stage: BookStage, turn: number, lag: number): HalfSurface {
  const angle = turn * Math.PI;
  return (distance, up) => {
    const share = distance / bookPage.width;
    const curl = lag * LEAF_CURL * Math.sin(angle) * share * share;
    const lift = archAt(stage, distance) * Math.cos(angle) - curl;
    return placed(stage, {
      x: distance * Math.cos(angle) - lift * Math.sin(angle),
      y: up,
      z: distance * Math.sin(angle) + lift * Math.cos(angle),
    });
  };
}

function leftSurface(stage: BookStage): HalfSurface {
  const turn = stage.pose.openness * Math.PI;
  return (distance, up, outward) => {
    const lift = outward === 0 ? -archAt(stage, distance) : outward;
    return placed(stage, {
      x: distance * Math.cos(turn) - lift * Math.sin(turn),
      y: up,
      z: distance * Math.sin(turn) + lift * Math.cos(turn),
    });
  };
}

function overlap(across: number, stripWidth: number): number {
  return Math.abs(across) < 0.05 ? 0 : (0.9 / Math.abs(across)) * stripWidth;
}

function pageSurface(surface: HalfSurface): PictureSurface {
  return (across, up) => surface(across * bookPage.width, up * bookPage.height, 0);
}

function placed({ pose, size }: BookStage, { x, y, z }: SpacePoint): Point {
  const { base, pitch, shift, yaw, zoom } = pose;
  const middle = bookPage.height * 0.45;
  const across = (x + shift) * Math.cos(yaw) + (y - middle) * Math.sin(yaw);
  const up = (y - middle) * Math.cos(yaw) - (x + shift) * Math.sin(yaw) + middle;
  const depth = up * Math.sin(pitch) - z * Math.cos(pitch);
  const scale = (zoom * bookPage.eye) / (bookPage.eye + depth);
  return {
    x: size.width / 2 + across * scale,
    y: base - (up * Math.cos(pitch) + z * Math.sin(pitch)) * scale,
  };
}

function rightSurface(stage: BookStage): HalfSurface {
  return (distance, up, outward) =>
    placed(stage, { x: distance, y: up, z: outward === 0 ? archAt(stage, distance) : -outward });
}

function stripCount(count: number, surface: PictureSurface): number {
  const start = surface(0, 0);
  const end = surface(1, 0);
  const length = Math.hypot(end.x - start.x, (end.y - start.y) * 0.3);
  return clamp(Math.ceil(length / 1.7), 3, count);
}

export type BookArt = { cover: Sheet; left: Sheet; right: Sheet };

export type BookLeaf = { back: Sheet; front: Sheet; lag: number; turn: number };

export type BookPose = {
  base: number;
  openness: number;
  pitch: number;
  shift: number;
  yaw: number;
  zoom: number;
};

export type BookStage = { context: CanvasRenderingContext2D; pose: BookPose; size: ScreenSize };

export type BookTab = { color: string; reach: number };

type HalfSurface = (distance: number, up: number, outward: number) => Point;

type PictureLook = {
  count: number;
  isOneSided?: boolean;
  shadeAt: (across: number) => number;
  surface: PictureSurface;
};

type PictureSurface = (across: number, up: number) => Point;

type SpacePoint = { x: number; y: number; z: number };
