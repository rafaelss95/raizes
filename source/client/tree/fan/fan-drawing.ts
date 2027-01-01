import type { FanSector } from '#source/client/tree/fan/fan-geometry';
import type { FanLayout } from '#source/client/views/fan-layout';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { shortCardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import { weakLevelBetween } from '#source/client/family/link-level';
import { weakLinkWords } from '#source/client/family/link-words';
import { firstName } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { inRem } from '#source/client/page/text-scale';
import { viewCopy } from '#source/client/texts/view-texts';
import {
  grandparentColor,
  parentColor,
  ringOpacity,
  textColor,
} from '#source/client/tree/fan/fan-colors';
import { LAST_CURVED_RING, pointAt } from '#source/client/tree/fan/fan-geometry';
import { curvedTextHtml, straightTextHtml, writtenText } from '#source/client/tree/fan/fan-text';
import { fanDashes } from '#source/client/tree/level-dashes';

const EMPTY_OPACITY = 0.08;
const EDGE_GAP_IN_PIXELS = 3;

export function fanSvg(layout: FanLayout): string {
  const { worldHeight, worldWidth } = layout;
  const slices = layout.sectors.map((sector) => sliceHtml(layout, sector));
  return `<svg class="fan-drawing world-drawing" viewBox="0 0 ${worldWidth} ${worldHeight}" style="width:${inRem(worldWidth)};height:${inRem(worldHeight)}">${slices.join('')}${rootHtml(layout)}</svg>`;
}

function emptySectorHtml(layout: FanLayout, sector: FanSector): string {
  const { childId, index, x, y } = sector;
  const shape = shapeHtml(layout, sector, EMPTY_OPACITY);
  if (childId == null || arcLength(layout, sector) <= 14) {
    return shape;
  }
  const parent = index % 2 === 0 ? viewCopy.father : viewCopy.mother;
  const label = viewCopy.unknownParent(parent, escapedHtml(personOf(childId).name));
  const mark = writtenText({ fill: 'var(--text-faint)', line: '?', size: 14, weight: 600, y: 5 });
  return `<g class="sector empty-sector" role="button" tabindex="0" data-suggest="${childId}" aria-label="${label}">${shape}<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${mark}</g></g>`;
}

function arcLength({ radius }: FanLayout, { endAngle, ring, startAngle }: FanSector): number {
  return ((endAngle - startAngle) * ((radius[ring - 1] ?? 0) + (radius[ring] ?? 0))) / 2;
}

function firstWord(id: string): string {
  return firstName(id).split(' ').at(0) ?? '';
}

function personSectorHtml(layout: FanLayout, sector: FanSector, id: string): string {
  const person = personOf(id);
  const { name } = person;
  const opacity = ringOpacity(sector.ring);
  const label = [name, kinshipLabel(viewState.rootId, id), weakLinkWords(id) ?? []]
    .flat()
    .join(', ');
  const text = {
    arc: arcLength(layout, sector),
    fill: textColor(opacity),
    layout,
    name: firstWord(id),
    sector,
    years: shortCardYears(person),
  };
  const textHtml = sector.ring <= LAST_CURVED_RING ? curvedTextHtml(text) : straightTextHtml(text);
  return `<g class="sector" role="button" tabindex="0" data-id="${id}" aria-label="${escapedHtml(label)}">${shapeHtml(layout, sector, opacity)}<title>${escapedHtml(name)}</title>${textHtml}</g>`;
}

function quarterOf({ count, index }: FanSector): number {
  return Math.floor(index / (count / 4));
}

function rootHtml({ center: { x, y }, isUpright, positions, radius }: FanLayout): string {
  const { rootId } = viewState;
  const [coreRadius = 0] = radius;
  const inner = coreRadius - 1;
  const halfDisc = isUpright
    ? `M ${x} ${y - inner} A ${inner} ${inner} 0 0 1 ${x} ${y + inner} Z`
    : `M ${x - inner} ${y} A ${inner} ${inner} 0 0 1 ${x + inner} ${y} Z`;
  const label = isViewer(rootId) ? viewCopy.viewer : firstWord(rootId);
  const size = Math.min(14, (inner * (isUpright ? 0.82 : 1.5)) / (label.length * 0.6));
  const position = positions.get(rootId) ?? { x, y };
  return `<g class="sector" role="button" tabindex="0" data-id="${rootId}" aria-label="${escapedHtml(personOf(rootId).name)}"><path class="sector-shape" d="${halfDisc}" fill="var(--text)"/><text x="${position.x - (isUpright ? 3 : 0)}" y="${position.y + 5}" font-size="${size}" font-weight="600" fill="var(--background)" text-anchor="middle">${escapedHtml(label)}</text></g>`;
}

function shapeHtml(layout: FanLayout, sector: FanSector, opacity: number): string {
  const { endAngle, index, ring, startAngle } = sector;
  const inner = layout.radius[ring - 1] ?? 0;
  const outer = layout.radius[ring] ?? 0;
  const corner = (distance: number, angle: number): string => {
    const { x, y } = pointAt(layout, distance, angle);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const start = corner(inner, startAngle);
  const outerSize = outer.toFixed(1);
  const innerSize = inner.toFixed(1);
  const color = ring === 1 ? parentColor(index) : grandparentColor(quarterOf(sector));
  return `<path class="sector-shape" d="M ${start} L ${corner(outer, startAngle)} A ${outerSize} ${outerSize} 0 0 1 ${corner(outer, endAngle)} L ${corner(inner, endAngle)} A ${innerSize} ${innerSize} 0 0 0 ${start} Z" fill="${color}" fill-opacity="${opacity}" stroke="var(--paper)" stroke-width="2"/>`;
}

function sliceHtml(layout: FanLayout, sector: FanSector): string {
  const { id, index, ring, startAngle } = sector;
  const quarters = ring === 1 ? `${index * 2} ${index * 2 + 1}` : `${quarterOf(sector)}`;
  const angle = ((startAngle - layout.startAngle) * 180) / Math.PI;
  const content =
    id == null ? emptySectorHtml(layout, sector) : personSectorHtml(layout, sector, id);
  return `<g class="fan-slice" data-quarters="${quarters}" data-angle="${angle.toFixed(1)}" data-ring="${ring}" data-index="${index}" data-origin="${layout.center.x} ${layout.center.y}">${content}${weakLinkHtml(layout, sector) ?? ''}</g>`;
}

function weakLinkHtml(layout: FanLayout, sector: FanSector): string | null {
  const { childId, endAngle, id, ring, startAngle } = sector;
  const level = id == null || childId == null ? null : weakLevelBetween(id, childId);
  if (level == null) {
    return null;
  }
  const distance = (layout.radius[ring - 1] ?? 0) + EDGE_GAP_IN_PIXELS;
  const [start, end] = [startAngle, endAngle].map((angle) => {
    const { x, y } = pointAt(layout, distance, angle);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const size = distance.toFixed(1);
  return `<path class="weak-link-arc" data-part="weak-link-arc" d="M ${start} A ${size} ${size} 0 0 1 ${end}" fill="none" stroke="var(--text)" stroke-dasharray="${fanDashes[level]}" stroke-linecap="round" stroke-width="2"/>`;
}
