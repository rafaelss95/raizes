import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Point } from '#source/client/motion/curves';
import { bezierPoints, ribbonPath } from '#source/client/motion/curves';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { NOW } from '#source/client/scenes/timeline/timeline-rows';
import { timelineTreeHtml } from '#source/client/scenes/timeline/timeline-tree';
import { treeInks } from '#source/client/tree/tree-ink';

const END_THICKNESS_IN_PIXELS = 2;
const NARROW_AXIS = 84;
const WIDE_PAGE = 760;
const ROOT_STEP = 16;
const factMarks = {
  [FactKind.BAPTISM]:
    '<path d="M0 -6.500C3.500 -2 4.800 .3 4.800 2.400A4.800 4.800 0 0 1 -4.800 2.400C-4.800 .3 -3.500 -2 0 -6.500Z"/>',
  [FactKind.BIRTH]: '<path d="M-7 4C-7 -3 -1 -7 7 -6.500C7.500 1.500 3.500 7 -3 6.500Z"/>',
  [FactKind.DEATH]:
    '<circle r="4.600" fill="var(--paper)" stroke="currentColor" stroke-width="2"/>',
  [FactKind.MARRIAGE]:
    '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="-3.200" cy="0" r="4.600"/><circle cx="3.200" cy="0" r="4.600"/></g>',
} satisfies Record<FactKind, string>;
const sideColors = new Map([
  ['father', 'var(--father-side)'],
  ['mother', 'var(--mother-side)'],
]);

export function drawTimeline(drawnShare: number): void {
  const page = elementOf('timeline-page', HTMLElement);
  const treeSpace = elementOf('timeline-tree', HTMLElement);
  const { ground, treeHeight } = pageMeasures(page);
  drawRoot(drawnShare);
  treeSpace.innerHTML = `<svg class="timeline-tree-drawing" width="${page.clientWidth}" height="${treeHeight + 60}" aria-hidden="true">${timelineTreeHtml(page.clientWidth, ground, treeInks)}</svg>`;
}

export function drawRoot(drawnShare: number): void {
  const page = elementOf('timeline-page', HTMLElement);
  const treeSpace = elementOf('timeline-tree', HTMLElement);
  const root = timelineRoot();
  const width = page.clientWidth;
  const { ground, isWide, treeHeight } = pageMeasures(page);
  treeSpace.style.height = `${treeHeight + (isWide ? 40 : 60)}px`;
  const height = page.scrollHeight;
  const axis = isWide ? width / 2 : NARROW_AXIS * textScale();
  const lastYear = [...timelineYears().querySelectorAll('.year-label')].at(-1);
  const last = lastYear == null ? treeHeight : middleOf(lastYear, page).y;
  const points = rootPoints({ axis, ground, last, middle: width / 2, start: treeHeight + 34 });
  const facts = [...timelineYears().querySelectorAll<HTMLElement>('.fact')].map((fact) =>
    factDrawing(fact, axis, page),
  );
  const ending = `<path d="M ${(axis + sway(last)).toFixed(1)} ${last - 9} l 6 9 l -6 9 l -6 -9 Z"/>`;
  const rootlets = facts.map(({ rootlet }) => rootlet).join('');
  const thickness = isWide ? 13 : 11;
  const endThickness = thickness + (END_THICKNESS_IN_PIXELS - thickness) * drawnShare;
  const drawing = `<path d="${ribbonPath(points, thickness, endThickness)}"/>${rootlets}${ending}`;
  root.setAttribute('viewBox', `0 0 ${width} ${height}`);
  root.setAttribute('width', String(width));
  root.setAttribute('height', String(height));
  root.innerHTML = `<clipPath id="until-the-end"><rect width="${width}" height="0"/></clipPath><g fill="${treeInks.limb}" opacity=".2">${drawing}</g><g clip-path="url(#until-the-end)" fill="${treeInks.limb}">${drawing}</g>${facts.map(({ mark }) => mark).join('')}`;
  followTimeline();
}

export function followTimeline(): void {
  const scroll = timelineScroll();
  const root = timelineRoot();
  const { clientHeight, scrollHeight, scrollTop } = scroll;
  const year = currentYearText(scroll);
  const isAtEnd = scrollTop + clientHeight >= scrollHeight - 4;
  const visibleUntil =
    isMotionReduced() || isAtEnd ? root.clientHeight : scrollTop + clientHeight * 0.72;
  root.querySelector('#until-the-end rect')?.setAttribute('height', visibleUntil.toFixed(0));
  for (const mark of root.querySelectorAll<SVGElement>('.mark')) {
    mark.classList.toggle('seen-mark', numberFrom(mark.dataset.top) - 18 <= visibleUntil);
  }
  showYear(year);
}

export function timelineRoot(): SVGSVGElement {
  return elementOf('timeline-root', SVGSVGElement);
}

export function timelineScroll(): HTMLElement {
  return elementOf('timeline-scroll', HTMLElement);
}

export function timelineYears(): HTMLElement {
  return elementOf('timeline-years', HTMLElement);
}

function currentYearText(scroll: HTMLElement): string {
  const { clientHeight } = scroll;
  const { top } = scroll.getBoundingClientRect();
  const year = [...timelineYears().querySelectorAll<HTMLElement>('.timeline-year')].findLast(
    (row) => row.getBoundingClientRect().top - top < clientHeight * 0.5,
  )?.dataset.year;
  return year == null || year === NOW ? '' : year;
}

function factDrawing(fact: HTMLElement, axis: number, page: HTMLElement): FactDrawing {
  const portraits = fact.querySelector<HTMLElement>('.portraits') ?? fact;
  const target = middleOf(portraits, page);
  const side = Math.sign(target.x - axis);
  const { y } = target;
  const x = axis + sway(y - 16);
  const points = bezierPoints(
    [
      { x, y: y - 18 },
      { x: x + side * 2, y: y - 4 },
      { x: x + side * 10, y: y - 1 },
      { x: target.x - side * (portraits.offsetWidth / 2 + 3), y },
    ],
    12,
  );
  const kind = Object.values(FactKind).find((name) => fact.classList.contains(name));
  const color = sideColors.get(fact.dataset.familySide ?? '') ?? 'var(--text)';
  return {
    mark: `<g class="mark" data-top="${y.toFixed(0)}" transform="translate(${x.toFixed(1)} ${(y - 18).toFixed(1)})" style="color:${color}"><circle class="mark-ground" r="11" fill="var(--paper)"/><g class="mark-drawing" fill="currentColor">${kind == null ? '' : factMarks[kind]}</g></g>`,
    rootlet: `<path d="${ribbonPath(points, 4, 1.2)}"/>`,
  };
}

function middleOf(element: Element, page: HTMLElement): Point {
  const bounds = element.getBoundingClientRect();
  const origin = page.getBoundingClientRect();
  return {
    x: bounds.left + bounds.width / 2 - origin.left,
    y: bounds.top + bounds.height / 2 - origin.top,
  };
}

function pageMeasures({ clientWidth }: HTMLElement): PageMeasures {
  const isWide = clientWidth >= WIDE_PAGE;
  const treeHeight = isWide ? 430 : 350;
  return { ground: treeHeight - 66, isWide, treeHeight };
}

function rootPoints({ axis, ground, last, middle, start }: RootLine): ReadonlyArray<Point> {
  const at = (y: number): Point => ({ x: axis + sway(y), y });
  const points = [
    ...bezierPoints(
      [
        { x: middle, y: ground - 26 },
        { x: middle, y: ground + 46 },
        { x: axis + sway(start), y: ground + 18 },
        at(start),
      ],
      24,
    ),
  ];
  for (let y = start + ROOT_STEP; y < last; y += ROOT_STEP) {
    points.push(at(y));
  }
  return [...points, at(last)];
}

function showYear(text: string): void {
  const year = elementOf('timeline-current-year', HTMLElement);
  if (year.textContent === text) {
    return;
  }
  year.textContent = text;
  if (text.length > 0 && !isMotionReduced()) {
    year.animate(
      [
        { opacity: 0.2, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220, easing: SMOOTH_EASING },
    );
  }
}

function sway(y: number): number {
  return Math.sin(y / 97) * 3.2 + Math.sin(y / 41 + 1.3) * 1.5;
}

type FactDrawing = { mark: string; rootlet: string };

type PageMeasures = { ground: number; isWide: boolean; treeHeight: number };

type RootLine = { axis: number; ground: number; last: number; middle: number; start: number };
