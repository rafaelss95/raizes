import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { Fragment } from 'react';
import type { GenerationList } from '#source/client/views/current-generations';
import { showIn } from '#source/client/app/react-root';
import { viewState } from '#source/client/app/view-state';
import { arrivingEasing } from '#source/client/design-system/easing';
import { playMotion } from '#source/client/design-system/element-motion';
import { readingPane } from '#source/client/page/areas';
import { isMotionReduced } from '#source/client/page/dom';
import { centerOf, HALF } from '#source/client/views/center';
import { currentGenerations } from '#source/client/views/current-generations';
import { forgetPortrait } from '#source/client/views/portrait-pane';
import { applyReadingLayout } from '#source/client/views/reading-layout';
import { isGenerationsView } from '#source/client/views/shown-view';
import { askForViewDrawings } from '#source/client/views/view-drawings';
import { revealGenerations } from '#source/client/views/view-motion';

const END_PIXELS = 4;
const INDEX_PIXELS = 70;
const PERSON_PLACE_RATIO = 0.45;
const ringShadows = [
  '0 0 0 0 color-mix(in srgb, var(--color) 70%, transparent)',
  '0 0 0 18px transparent',
];
const shown: ShownGenerations = {
  currentLevel: null,
  drawingCount: 0,
  list: { direct: new Set(), generations: [] },
};
const target: Target = { level: null, personId: null };

export function renderGenerations(): void {
  applyReadingLayout();
  target.level = null;
  forgetPortrait();
  shown.list = currentGenerations();
  shown.drawingCount += 1;
  drawGenerations(null);
  const line = lineOf(target.personId) ?? lineOf(viewState.rootId);
  if (line != null) {
    target.personId = null;
    flyToLine(line);
  }
  revealGenerations();
}

export function setGenerationsPerson(id: string | null): void {
  target.personId = id;
}

export function startGenerationsView(): void {
  const pane = readingPane();
  pane.addEventListener('keydown', forgetLevel);
  pane.addEventListener('pointerdown', forgetLevel);
  pane.addEventListener('touchstart', forgetLevel, { passive: true });
  pane.addEventListener('wheel', forgetLevel, { passive: true });
  pane.addEventListener('scroll', markGeneration, { passive: true });
  pane.addEventListener('click', followGenerationLink);
}

function currentSection(pane: HTMLElement): HTMLElement | null {
  const sections = [...pane.querySelectorAll<HTMLElement>('.generation')];
  const [firstSection = null] = sections;
  const requested = sections.find((section) => section.dataset.level === target.level);
  if (requested != null) {
    return requested;
  }
  const top = pane.getBoundingClientRect().top + INDEX_PIXELS;
  const isAtEnd =
    pane.scrollTop > 0 && pane.scrollTop + pane.clientHeight >= pane.scrollHeight - END_PIXELS;
  const reached = isAtEnd
    ? sections
    : sections.filter((section) => section.getBoundingClientRect().top <= top);
  return reached.at(-1) ?? firstSection;
}

function drawGenerations(currentLevel: number | null): void {
  const { drawingCount, list } = shown;
  shown.currentLevel = currentLevel;
  const sections = askForViewDrawings()?.generations({ currentLevel, list });
  showIn(readingPane(), <Fragment key={`generations ${drawingCount}`}>{sections}</Fragment>);
}

function flyToLine(line: HTMLElement): void {
  const pane = readingPane();
  const area = pane.getBoundingClientRect();
  pane.scrollTop +=
    centerOf(line.getBoundingClientRect()).y - area.top - area.height * PERSON_PLACE_RATIO;
  target.level = line.closest<HTMLElement>('.generation')?.dataset.level ?? null;
  markGeneration();
  if (!isMotionReduced()) {
    const monogram = line.querySelector<HTMLElement>('.monogram');
    if (monogram != null) {
      playMotion(
        monogram,
        { boxShadow: ringShadows },
        { curve: arrivingEasing, delay: 520, duration: 1100, repeat: 1 },
      );
    }
  }
}

function followGenerationLink(event: MouseEvent): void {
  const link =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>('[data-generation-link]')
      : null;
  if (link == null) {
    return;
  }
  target.level = link.dataset.generationLink ?? null;
  markGeneration();
  currentSection(readingPane())?.scrollIntoView({
    behavior: isMotionReduced() ? 'auto' : 'smooth',
    block: 'start',
  });
}

function forgetLevel(): void {
  target.level = null;
}

function lineOf(id: string | null): HTMLElement | null {
  return id == null
    ? null
    : readingPane().querySelector<HTMLElement>(`[data-person-row="${CSS.escape(id)}"]`);
}

function markGeneration(): void {
  if (!isGenerationsView()) {
    return;
  }
  const pane = readingPane();
  const level = numberOrNull(currentSection(pane)?.dataset.level);
  if (level == null || level === shown.currentLevel) {
    return;
  }
  const link = pane.querySelector<HTMLElement>(`[data-generation-link="${level}"]`);
  if (link != null) {
    showLink(link);
  }
  drawGenerations(level);
}

function showLink(link: HTMLElement): void {
  const index = link.parentElement;
  index?.scrollTo({
    behavior: 'smooth',
    left: link.offsetLeft - index.clientWidth * HALF + link.offsetWidth * HALF,
  });
}

type ShownGenerations = { currentLevel: number | null; drawingCount: number; list: GenerationList };

type Target = { level: string | null; personId: string | null };
