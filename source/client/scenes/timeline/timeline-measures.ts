import type { Point } from '#source/client/motion/curves';
import type { MeasuredFact, MeasuredYear } from '#source/client/scenes/timeline/root-drawing';
import type { Fact } from '#source/client/scenes/timeline/timeline-facts';
import type { TimelineYear } from '#source/client/scenes/timeline/timeline-years';
import { familySide } from '#source/client/family/family-side';
import { textScale } from '#source/client/page/text-scale';

export const NOW_GAP_IN_PIXELS = 44;
const GROUND_DEPTH = 66;
const MARK_DROP = 14;
const NARROW_AXIS = 84;
const WIDE_PAGE = 760;
const treeHeights = { narrow: 350, wide: 430 };
const treeMargins = { narrow: 60, wide: 40 };

export function measuredYears(
  page: HTMLElement,
  years: ReadonlyArray<TimelineYear>,
  firstYear: number,
): ReadonlyArray<MeasuredYear> {
  const origin = page.getBoundingClientRect();
  const rows = [...page.querySelectorAll<HTMLElement>('[data-part="timeline-year"]')];
  return rows
    .slice(firstYear)
    .map((row, index) => measuredYear(row, years[firstYear + index] ?? null, origin));
}

export function pageShape(width: number): PageShape {
  const isWide = width >= WIDE_PAGE;
  const look = isWide ? 'wide' : 'narrow';
  const treeHeight = treeHeights[look];
  return {
    axis: isWide ? width / 2 : NARROW_AXIS * textScale(),
    ground: treeHeight - GROUND_DEPTH,
    isWide,
    middle: width / 2,
    space: treeHeight + treeMargins[look],
    treeHeight,
  };
}

function measuredFacts(
  row: HTMLElement,
  facts: ReadonlyArray<Fact>,
  place: Point,
): ReadonlyArray<MeasuredFact> {
  let { y: top } = place;
  const items = [...row.querySelectorAll<HTMLElement>('[data-part="fact"]')];
  return facts.flatMap(({ kind, people: [personId = ''] }, position) => {
    const item = items[position];
    const portraits = item?.querySelector<HTMLElement>('[data-part="portraits"]');
    if (item == null || portraits == null) {
      return [];
    }
    const bounds = item.getBoundingClientRect();
    const faces = portraits.getBoundingClientRect();
    const itemTop = top;
    top += bounds.height;
    return [
      {
        kind,
        side: familySide(personId) ?? '',
        width: portraits.offsetWidth,
        x: faces.left + faces.width / 2 - place.x,
        y: itemTop + faces.top - bounds.top + faces.height / 2,
      },
    ];
  });
}

function measuredYear(row: HTMLElement, year: TimelineYear | null, origin: DOMRect): MeasuredYear {
  const top = row.getBoundingClientRect().top - origin.top;
  const firstTop = top + (year?.gap ?? NOW_GAP_IN_PIXELS) + MARK_DROP * textScale();
  const label = row.querySelector('[data-part="year-label"]') ?? row;
  return {
    facts: measuredFacts(row, year?.facts ?? [], { x: origin.left, y: firstTop }),
    labelMiddle: firstTop + label.getBoundingClientRect().height / 2,
    top,
  };
}

type PageShape = {
  axis: number;
  ground: number;
  isWide: boolean;
  middle: number;
  space: number;
  treeHeight: number;
};
