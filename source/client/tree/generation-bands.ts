import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { momentOf } from '#source/client/family/life-events';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { treeCopy } from '#source/client/texts/tree-texts';
import { levelGap } from '#source/client/tree/canopy-measures';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { PersonRole } from '#source/client/tree/canopy-types';
import { viewTransform } from '#source/client/tree/layout-store';
import { followView } from '#source/client/tree/view-followers';
import { generationName } from '#source/client/views/generation-name';

const FARTHEST_NAMED_SCALE = 0.3;
const PIXELS_UNDER_CARDS = 12;
const LEAST_LABEL_STEP_IN_PIXELS = 15;
const bandLayers = ['generation-labels', 'generation-stripes'] as const;
const drawn = { scale: 0, shortestBand: 0 };

export function drawGenerationBands(layout: CanopyLayout): void {
  const bands = generationBands(layout);
  drawn.scale = 0;
  drawn.shortestBand = Math.min(...bands.slice(1).map((band) => band.height));
  elementOf('generation-stripes', HTMLElement).innerHTML = bands
    .flatMap(({ height, level, top }) =>
      isOdd(level) ? [`<i style="--band-top:${top};--band-height:${height}"></i>`] : [],
    )
    .join('');
  elementOf('generation-labels', HTMLElement).innerHTML = bands
    .map(({ labelTop, level, name, years }) => {
      const period = years == null ? '' : ` <small>${years}</small>`;
      return `<div class="generation-label" data-parity="${isOdd(level) ? 'odd' : 'even'}" style="--band-top:${labelTop}"><b>${escapedHtml(name)}</b>${period}</div>`;
    })
    .join('');
}

export function startGenerationBands(): void {
  followView(placeBands);
}

function birthYears(ids: ReadonlyArray<string>): string | null {
  const years = ids.flatMap((id) => {
    const person = personOf(id);
    const year = momentOf(person, LifeFact.BIRTH).year ?? momentOf(person, LifeFact.BAPTISM).year;
    return year == null ? [] : [numberFrom(year)];
  });
  return years.length === 0 ? null : treeCopy.birthYears(Math.min(...years), Math.max(...years));
}

function generationBands(layout: CanopyLayout): ReadonlyArray<GenerationBand> {
  const { boxes, placedPeople, worldHeight } = layout;
  const rows = new Map<number, GenerationRow>();
  for (const { id, isLeaf, level, role, y } of placedPeople) {
    if (isLeaf) {
      continue;
    }
    const row = rows.get(level) ?? { hasDescendants: false, ids: [], level, y };
    row.hasDescendants ||= role === PersonRole.DESCENDANT;
    row.ids.push(id);
    rows.set(level, row);
  }
  for (const { ids, y } of boxes) {
    const row = [...rows.values()].find((other) => Math.abs(other.y - y) < 1);
    row?.ids.push(...ids);
  }
  const ordered = [...rows.values()].toSorted((one, other) => other.level - one.level);
  const startOf = ({ y }: GenerationRow): number => y - levelGap() + PIXELS_UNDER_CARDS;
  return ordered.map((row, index) => {
    const { hasDescendants, ids, level } = row;
    const below = ordered[index + 1];
    const start = startOf(row);
    const top = index === 0 ? 0 : start;
    const bottom = below == null ? worldHeight : startOf(below);
    const { heading, link } = generationName(level, hasDescendants);
    return {
      height: bottom - top,
      labelTop: start,
      level,
      name: level === 0 || (level < 0 && !hasDescendants) ? heading : link,
      top,
      years: birthYears(ids),
    };
  });
}

function isOdd(level: number): boolean {
  return Math.abs(level) % 2 === 1;
}

function placeBands(shouldAnimate: boolean): void {
  if (currentCanopy() == null) {
    return;
  }
  const { scale, y } = viewTransform;
  for (const name of bandLayers) {
    const { classList, style } = elementOf(name, HTMLElement);
    classList.toggle('still', !shouldAnimate);
    classList.toggle('dense', drawn.shortestBand * scale < LEAST_LABEL_STEP_IN_PIXELS);
    classList.toggle('distant', scale < FARTHEST_NAMED_SCALE);
    if (drawn.scale !== scale) {
      style.setProperty('--view-scale', String(scale));
    }
    style.transform = `translateY(${y}px)`;
  }
  drawn.scale = scale;
}

type GenerationBand = {
  height: number;
  labelTop: number;
  level: number;
  name: string;
  top: number;
  years: string | null;
};

type GenerationRow = { hasDescendants: boolean; ids: string[]; level: number; y: number };
