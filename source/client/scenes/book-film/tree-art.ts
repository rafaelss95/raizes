import type { BrandTree } from '#source/client/scenes/book-film/brand-tree';
import type { Area, Sheet } from '#source/client/scenes/book-film/sheets';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { fillEmblem } from '#source/client/scenes/book-film/brand-tree';
import { TREE_SIDE } from '#source/client/scenes/book-film/sap-map';
import { blankSheet, spreadColors } from '#source/client/scenes/book-film/sheets';

const GLOW_SIDE = 256;
const SHADOW_SIDE = 300;
const agedColors = ['#a06a18', '#7c4c0e', '#b98429', '#7c4c0e', '#a06a18'];
const barkColors = ['#a8703a', '#7a4a22', '#4a2a12'];
const brightColors = ['#fff0bd', '#e0ae4e', '#f6d88c', '#c08a30', '#f0cd7e', '#d9a441'];

export function createdTreeArt(tree: BrandTree, side: number): TreeArt {
  const emblem = emblemSheet(tree, side, brightColors);
  return {
    aged: emblemSheet(tree, side, agedColors),
    emblem,
    glow: glowSheet(emblem),
    shadow: shadowSheet(tree, emblem),
    sketch: sketchSheet(tree, side),
    spark: sparkSheet(tree, side),
    wood: woodSheet(tree, side),
  };
}

export function treeSheet(side: number): Sheet {
  const sheet = blankSheet({ height: TREE_SIDE, width: TREE_SIDE }, side / TREE_SIDE);
  const { context } = sheet;
  context.lineJoin = 'round';
  return sheet;
}

function drawGrooves(context: CanvasRenderingContext2D, look: GrooveLook): void {
  const { area, colorAt, count, length, seed, widthAt } = look;
  for (let index = 0; index < count; index += 1) {
    const x = area.x + seededNoise(`${seed}-x`, index) * area.width;
    const y = area.y + seededNoise(`${seed}-y`, index) * area.height;
    const drop = length + seededNoise(`${seed}-length`, index) * length * 2.4;
    const bend = (seededNoise(`${seed}-bend`, index) - 0.5) * 16;
    Object.assign(context, { lineWidth: widthAt(index), strokeStyle: colorAt(index) });
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + bend, y + drop / 2, x - bend * 0.7, y + drop);
    context.stroke();
  }
}

function emblemSheet(tree: BrandTree, side: number, colors: ReadonlyArray<string>): Sheet {
  const sheet = treeSheet(side);
  const { context } = sheet;
  context.fillStyle = goldFill(context, colors);
  fillEmblem(context, tree);
  return sheet;
}

function glowSheet(emblem: Sheet): Sheet {
  const sheet = blankSheet({ height: GLOW_SIDE, width: GLOW_SIDE });
  const { context } = sheet;
  Object.assign(context, { shadowBlur: 11, shadowColor: 'rgb(255 200 96)', shadowOffsetX: 600 });
  context.drawImage(emblem.canvas, 28 - 600, 28, 200, 200);
  context.drawImage(emblem.canvas, 28 - 600, 28, 200, 200);
  return sheet;
}

function goldFill(
  context: CanvasRenderingContext2D,
  colors: ReadonlyArray<string>,
): CanvasGradient {
  return spreadColors(context.createLinearGradient(0, 0, 500, TREE_SIDE), colors);
}

function shadowSheet(tree: BrandTree, emblem: Sheet): Sheet {
  const sheet = blankSheet({ height: SHADOW_SIDE, width: SHADOW_SIDE });
  const { context } = sheet;
  Object.assign(context, { shadowBlur: 13, shadowColor: 'rgb(2 10 6/.85)', shadowOffsetX: 700 });
  context.drawImage(emblem.canvas, 50 - 700, 50, 200, 200);
  context.translate(50 - 700, 50);
  context.scale(200 / TREE_SIDE, 200 / TREE_SIDE);
  fillEmblem(context, tree);
  return sheet;
}

function sketchSheet({ limbs }: BrandTree, side: number): Sheet {
  const sheet = treeSheet(side);
  const { context } = sheet;
  context.fillStyle = 'rgb(46 24 6/.72)';
  context.fill(limbs);
  context.clip(limbs);
  const gold = goldFill(context, brightColors);
  context.strokeStyle = gold;
  context.lineWidth = 11;
  context.stroke(limbs);
  context.globalAlpha = 0.65;
  drawGrooves(context, {
    area: { height: 250, width: 120, x: 340, y: 470 },
    colorAt: () => gold,
    count: 46,
    length: 26,
    seed: 'sketch',
    widthAt: () => 1.6,
  });
  return sheet;
}

function sparkSheet({ limbs }: BrandTree, side: number): Sheet {
  const sheet = treeSheet(side);
  sheet.context.fillStyle = '#fff6d0';
  sheet.context.fill(limbs);
  return sheet;
}

function woodSheet({ limbs }: BrandTree, side: number): Sheet {
  const sheet = treeSheet(side);
  const { context } = sheet;
  context.fillStyle = '#2b170a';
  context.fill(limbs);
  context.clip(limbs);
  context.globalCompositeOperation = 'source-atop';
  const layers = [
    { alpha: 1, color: '#7d4c24', x: -7, y: -2 },
    { alpha: 0.55, color: '#c98d4b', x: -15, y: -6 },
  ];
  for (const { alpha, color, x, y } of layers) {
    context.save();
    context.translate(x, y);
    Object.assign(context, { fillStyle: color, globalAlpha: alpha });
    context.fill(limbs);
    context.restore();
  }
  context.fillStyle = spreadColors(context.createLinearGradient(330, 0, 470, 0), barkColors);
  context.globalAlpha = 0.4;
  context.fillRect(300, 470, 200, 330);
  context.globalAlpha = 1;
  drawGrooves(context, {
    area: { height: 230, width: 90, x: 362, y: 480 },
    colorAt: (index) =>
      seededNoise('bark-tone', index) < 0.6 ? 'rgb(34 16 4/.5)' : 'rgb(240 186 116/.35)',
    count: 80,
    length: 18,
    seed: 'bark',
    widthAt: (index) => 1.5 + seededNoise('bark-width', index) * 2.5,
  });
  const warmth = context.createRadialGradient(400, 760, 10, 400, 760, 330);
  context.fillStyle = spreadColors(warmth, ['rgb(255 190 92/.8)', 'rgb(255 170 70/0)']);
  context.fillRect(0, 0, TREE_SIDE, TREE_SIDE);
  return sheet;
}

type GrooveLook = {
  area: Area;
  colorAt: (index: number) => CanvasGradient | string;
  count: number;
  length: number;
  seed: string;
  widthAt: (index: number) => number;
};

export type TreeArt = {
  aged: Sheet;
  emblem: Sheet;
  glow: Sheet;
  shadow: Sheet;
  sketch: Sheet;
  spark: Sheet;
  wood: Sheet;
};
