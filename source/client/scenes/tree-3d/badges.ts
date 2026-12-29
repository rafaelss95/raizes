import type { TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { isViewer } from '#source/client/app/viewer';
import { personOf } from '#source/client/family/family-store';
import { firstName, initials } from '#source/client/family/names';
import { TreeSide } from '#source/client/scenes/tree-3d/tree-types';
import { tree3DCopy } from '#source/client/texts/tree-3d-texts';

export const badgeSize = { faceHeight: 132, nameHeight: 48, width: 300 };
const FONT_IN_PIXELS = 34;
const LONGEST_NAME = 286;
const MIDDLE = 150;
const NAME_Y = 153;
const SERIF_FONT = '"Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif", Georgia, serif';
const sideTones = {
  [TreeSide.FATHER]: '#a6cdb2',
  [TreeSide.MOTHER]: '#e6b58c',
  [TreeSide.ROOT]: '#f4ead6',
} satisfies Record<TreeSide, string>;

export function badgeName(id: string): string {
  return isViewer(id)
    ? tree3DCopy.you
    : firstName(id).split(' ').slice(0, 2).join(' ').replace(tree3DCopy.trailingParticle, '');
}

export function drawnBadge(person: TreePerson): Badge {
  const image = document.createElement('canvas');
  image.width = badgeSize.width;
  image.height = badgeSize.faceHeight + badgeSize.nameHeight;
  const context = image.getContext('2d');
  if (context == null) {
    return { halfNameWidth: 0, image };
  }
  drawFace(context, person);
  return { halfNameWidth: drawName(context, badgeName(person.id)) / 2, image };
}

function drawFace(context: CanvasRenderingContext2D, { id, isSmaller, side }: TreePerson): void {
  const tone = sideTones[side];
  context.beginPath();
  context.arc(MIDDLE, 70, isSmaller ? 46 : 58, 0, 7);
  Object.assign(context, {
    fillStyle: isSmaller ? 'rgba(16,30,25,.88)' : tone,
    lineWidth: 5,
    strokeStyle: tone,
  });
  context.fill();
  context.stroke();
  Object.assign(context, {
    fillStyle: isSmaller ? tone : '#14241e',
    font: serifFont(isSmaller ? 36 : 46),
    textAlign: 'center',
    textBaseline: 'middle',
  });
  context.fillText(initials(personOf(id).name), MIDDLE, 72);
}

function drawName(context: CanvasRenderingContext2D, name: string): number {
  Object.assign(context, { font: serifFont(FONT_IN_PIXELS) });
  const fitting = Math.min(1, LONGEST_NAME / context.measureText(name).width);
  Object.assign(context, {
    fillStyle: '#fbf4e4',
    font: serifFont(FONT_IN_PIXELS * fitting),
    lineJoin: 'round',
    lineWidth: 8,
    strokeStyle: 'rgba(10,20,16,.82)',
  });
  context.strokeText(name, MIDDLE, NAME_Y);
  context.fillText(name, MIDDLE, NAME_Y);
  return Math.min(LONGEST_NAME, context.measureText(name).width);
}

function serifFont(size: number): string {
  return `600 ${size}px ${SERIF_FONT}`;
}

export type Badge = { halfNameWidth: number; image: HTMLCanvasElement };
