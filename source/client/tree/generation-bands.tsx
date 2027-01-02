import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { showIn } from '#source/client/app/react-root';
import { viewState } from '#source/client/app/view-state';
import {
  BandLabel,
  BandParity,
  BandProof,
  BandStripe,
} from '#source/client/design-system/tree/generation-band';
import { shownProof } from '#source/client/family/ancestor-proof';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { momentOf } from '#source/client/family/life-events';
import { elementOf } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { shortPercentText } from '#source/client/texts/percent-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { isGrouped } from '#source/client/tree/canopy-items';
import { levelGap } from '#source/client/tree/canopy-measures';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { PersonRole } from '#source/client/tree/canopy-types';
import { viewTransform } from '#source/client/tree/layout-store';
import { followView } from '#source/client/tree/view-followers';
import { generationName } from '#source/client/views/generation-name';
import { greatest, least } from '#source/domain/extremes';

const PIXELS_UNDER_CARDS = 12;
const columnWidths = { across: 58, upright: 32 };
const nameWidths = { letter: 6, margins: 10 };
const leastBands = { everyName: 12, proof: 44, upright: 112, years: 150 };
const bandLayers = ['generation-labels', 'generation-stripes'] as const;
const drawn = { longestWord: 0, scale: 0, shortestBand: 0 };

export function drawGenerationBands(layout: CanopyLayout): void {
  const bands = generationBands(layout);
  const proofs = shownProof(viewState.rootId);
  drawn.longestWord = greatest(
    bands.flatMap(({ name }) => name.far.split(' ').map((word) => word.length)),
  );
  drawn.scale = 0;
  drawn.shortestBand = least(bands.slice(1).map((band) => band.height));
  showIn(
    elementOf('generation-stripes', HTMLElement),
    bands.flatMap(({ height, level, top }) =>
      isOdd(level) ? [<BandStripe height={String(height)} key={level} top={String(top)} />] : [],
    ),
  );
  showIn(
    elementOf('generation-labels', HTMLElement),
    bands.map(({ height, level, name, top, years }) => {
      const counts = proofs.get(level);
      return (
        <BandLabel
          farName={name.far}
          height={String(height)}
          key={level}
          name={name.near}
          parity={isOdd(level) ? BandParity.ODD : BandParity.EVEN}
          progress={counts == null ? undefined : level}
          top={String(top)}
          years={years}
        >
          {counts == null ? null : (
            <BandProof share={String(counts.document / counts.total)}>
              {shortPercentText(counts.document, counts.total)}
            </BandProof>
          )}
        </BandLabel>
      );
    }),
  );
}

export function generationColumnWidth(scale: number): number {
  if (currentCanopy() == null) {
    return 0;
  }
  return (areNamesUpright(scale) ? columnWidths.upright : acrossWidth()) * textScale();
}

export function startGenerationBands(): void {
  followView(placeBands);
}

function acrossWidth(): number {
  return Math.max(columnWidths.across, drawn.longestWord * nameWidths.letter + nameWidths.margins);
}

function areNamesUpright(scale: number): boolean {
  return (drawn.shortestBand * scale) / textScale() >= leastBands.upright;
}

function birthYears(ids: ReadonlyArray<string>): string | null {
  const years = ids.flatMap((id) => {
    const person = personOf(id);
    const year = momentOf(person, LifeFact.BIRTH).year ?? momentOf(person, LifeFact.BAPTISM).year;
    return year == null ? [] : [numberFrom(year)];
  });
  return years.length === 0 ? null : treeCopy.birthYears(least(years), greatest(years));
}

function generationBands(layout: CanopyLayout): ReadonlyArray<GenerationBand> {
  const { boxes, placedPeople, worldHeight } = layout;
  const rows = new Map<number, GenerationRow>();
  const apart = placedPeople.filter((placed) => !isGrouped(placed));
  for (const { id, level, role, y } of apart) {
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
    const top = index === 0 ? 0 : startOf(row);
    const bottom = below == null ? worldHeight : startOf(below);
    return {
      height: bottom - top,
      level,
      name: shownName(level, hasDescendants),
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
  if (drawn.scale !== scale) {
    drawn.scale = scale;
    sizeBands(scale);
  }
  for (const name of bandLayers) {
    const { classList, style } = elementOf(name, HTMLElement);
    classList.toggle('still', !shouldAnimate);
    style.transform = `translateY(${y}px)`;
  }
}

function sizeBands(scale: number): void {
  const shortest = (drawn.shortestBand * scale) / textScale();
  const width = String(generationColumnWidth(scale) / textScale());
  for (const name of ['generation-labels', 'minimap']) {
    elementOf(name, HTMLElement).style.setProperty('--column-width', width);
  }
  for (const name of bandLayers) {
    const { classList, style } = elementOf(name, HTMLElement);
    classList.toggle('dense', shortest < leastBands.everyName);
    classList.toggle('upright', areNamesUpright(scale));
    classList.toggle('with-proof', shortest >= leastBands.proof);
    classList.toggle('with-years', shortest >= leastBands.years);
    style.setProperty('--view-scale', String(scale / textScale()));
  }
}

function shownName(level: number, hasDescendants: boolean): BandName {
  const { heading, link } = generationName(level, hasDescendants);
  const isNamedByHeading = level === 0 || (level < 0 && !hasDescendants);
  return { far: link, near: isNamedByHeading ? heading : link };
}

type BandName = { far: string; near: string };

type GenerationBand = {
  height: number;
  level: number;
  name: BandName;
  top: number;
  years: string | null;
};

type GenerationRow = { hasDescendants: boolean; ids: string[]; level: number; y: number };
