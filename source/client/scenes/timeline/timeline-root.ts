import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Point } from '#source/client/motion/curves';
import type { MeasuredFact, RootMark } from '#source/client/scenes/timeline/root-drawing';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { rootDrawing } from '#source/client/scenes/timeline/root-drawing';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { NOW } from '#source/client/scenes/timeline/timeline-rows';
import { timelineTree } from '#source/client/scenes/timeline/timeline-tree';
import { timelineTreeHtml } from '#source/client/scenes/timeline/timeline-tree-html';
import { treeInks } from '#source/client/tree/tree-ink';

const NARROW_AXIS = 84;
const WIDE_PAGE = 760;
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
  treeSpace.innerHTML = `<svg class="timeline-tree-drawing" width="${page.clientWidth}" height="${treeHeight + 60}" aria-hidden="true">${timelineTreeHtml(timelineTree(page.clientWidth, ground, treeInks), treeInks.limb)}</svg>`;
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
  const facts = [...timelineYears().querySelectorAll<HTMLElement>('.fact')].map((fact) =>
    measuredFact(fact, page),
  );
  const { endingPath, marks, rootPath, rootletPaths } = rootDrawing({
    axis,
    drawnShare,
    facts,
    ground,
    isWide,
    last,
    middle: width / 2,
    treeHeight,
  });
  const paths = [rootPath, ...rootletPaths, endingPath].map((path) => `<path d="${path}"/>`);
  const drawing = paths.join('');
  root.setAttribute('viewBox', `0 0 ${width} ${height}`);
  root.setAttribute('width', String(width));
  root.setAttribute('height', String(height));
  root.innerHTML = `<clipPath id="until-the-end"><rect width="${width}" height="0"/></clipPath><g fill="${treeInks.limb}" opacity=".2">${drawing}</g><g clip-path="url(#until-the-end)" fill="${treeInks.limb}">${drawing}</g>${marks.map((mark) => markHtml(mark)).join('')}`;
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

function markHtml({ kind, side, top, x, y }: RootMark): string {
  const color = sideColors.get(side) ?? 'var(--text)';
  return `<g class="mark" data-top="${top.toFixed(0)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" style="color:${color}"><circle class="mark-ground" r="11" fill="var(--paper)"/><g class="mark-drawing" fill="currentColor">${kind == null ? '' : factMarks[kind]}</g></g>`;
}

function measuredFact(fact: HTMLElement, page: HTMLElement): MeasuredFact {
  const portraits = fact.querySelector<HTMLElement>('.portraits') ?? fact;
  return {
    ...middleOf(portraits, page),
    kind: Object.values(FactKind).find((name) => fact.classList.contains(name)) ?? null,
    side: fact.dataset.familySide ?? '',
    width: portraits.offsetWidth,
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

type PageMeasures = { ground: number; isWide: boolean; treeHeight: number };
