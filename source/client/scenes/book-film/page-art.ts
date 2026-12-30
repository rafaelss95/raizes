import type { Area, Sheet } from '#source/client/scenes/book-film/sheets';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import {
  addGrain,
  blankSheet,
  spreadColors,
  traceBox,
} from '#source/client/scenes/book-film/sheets';

const STAIN_COUNT = 90;
export const spread = { height: bookPage.height, width: bookPage.width * 2 };
export const spreadArea: Area = { ...spread, x: 0, y: 0 };
export const windowArea: Area = {
  height: spread.height - 30,
  width: spread.width - 30,
  x: 15,
  y: 15,
};
export const treeFoot = { x: spread.width / 2, y: spread.height - 42 };
const brassColors = ['#8f621c', '#e2b257', '#a8741f', '#f0cd7e', '#9a6a22', '#e2b257'];
const lights = [
  { color: '255 196 100/.34', radius: 175, y: treeFoot.y - 70 },
  { color: '255 190 90/.62', radius: 130, y: treeFoot.y - 8 },
  { color: '255 232 160/.6', radius: 60, y: treeFoot.y },
];
const nightColors = ['#0c1f18', '#17382b', '#1d3a24', '#120f06'];

export function createdPageArt(scale: number): PageArt {
  return {
    frame: frameSheet(scale),
    hollow: hollowSheet(scale),
    night: nightSheet(scale),
    paper: paperSheet(scale),
  };
}

export function grownArea({ height, width, x, y }: Area, margin: number): Area {
  return { height: height + margin * 2, width: width + margin * 2, x: x - margin, y: y - margin };
}

function fillSpread(context: CanvasRenderingContext2D, color: CanvasGradient | string): void {
  Object.assign(context, { fillStyle: color });
  context.fillRect(0, 0, spread.width, spread.height);
}

function frameSheet(scale: number): Sheet {
  const sheet = blankSheet(spread, scale);
  const { context } = sheet;
  const { height, width } = spread;
  context.strokeStyle = spreadColors(
    context.createLinearGradient(0, 0, width, height),
    brassColors,
  );
  context.lineWidth = 1.5;
  traceBox(sheet, grownArea(windowArea, 0.6), 5.4);
  context.stroke();
  context.lineWidth = 0.5;
  traceBox(sheet, grownArea(windowArea, 5), 7);
  context.stroke();
  return sheet;
}

function hollowSheet(scale: number): Sheet {
  const sheet = blankSheet(spread, scale);
  const { context } = sheet;
  const { height, width } = spread;
  Object.assign(context, {
    fillStyle: '#000',
    shadowBlur: 17 * scale,
    shadowColor: 'rgb(4 8 4/.9)',
    shadowOffsetX: 4 * scale,
    shadowOffsetY: 7 * scale,
  });
  context.beginPath();
  context.rect(-90, -90, width + 180, 90);
  context.rect(-90, height, width + 180, 90);
  context.rect(-90, 0, 90, height);
  context.rect(width, 0, 90, height);
  context.fill();
  return sheet;
}

function nightSheet(scale: number): Sheet {
  const sheet = blankSheet(spread, scale);
  const { context } = sheet;
  const { height } = spread;
  fillSpread(context, spreadColors(context.createLinearGradient(0, 0, 0, height), nightColors));
  for (const { color, radius, y } of lights) {
    const light = context.createRadialGradient(treeFoot.x, y, 2, treeFoot.x, y, radius);
    fillSpread(context, spreadColors(light, [`rgb(${color})`, 'rgb(255 170 70/0)']));
  }
  return sheet;
}

function paperSheet(scale: number): Sheet {
  const sheet = blankSheet(spread, scale);
  const { context } = sheet;
  const { height, width } = spread;
  fillSpread(context, '#e8d3a6');
  for (let index = 0; index < STAIN_COUNT; index += 1) {
    const x = seededNoise('stain-x', index) * width;
    const y = seededNoise('stain-y', index) * height;
    const radius = 12 + seededNoise('stain-size', index) * 46;
    const isLight = seededNoise('stain-tone', index) < 0.5;
    const color = isLight ? 'rgb(255 240 202/.3)' : 'rgb(140 88 34/.11)';
    const stain = context.createRadialGradient(x, y, 0, x, y, radius);
    fillSpread(context, spreadColors(stain, [color, 'rgb(150 98 44/0)']));
  }
  const edges = [
    context.createLinearGradient(0, 0, 40, 0),
    context.createLinearGradient(width, 0, width - 40, 0),
    context.createLinearGradient(0, 0, 0, 40),
    context.createLinearGradient(0, height, 0, height - 40),
  ];
  for (const edge of edges) {
    fillSpread(context, spreadColors(edge, ['rgb(96 54 16/.38)', 'rgb(96 54 16/0)']));
  }
  addGrain(sheet, 0.07);
  return sheet;
}

export type PageArt = { frame: Sheet; hollow: Sheet; night: Sheet; paper: Sheet };
