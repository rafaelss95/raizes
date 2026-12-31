import { viewState } from '#source/client/app/view-state';
import { readingPane } from '#source/client/page/areas';
import { isMotionReduced } from '#source/client/page/dom';
import { centerOf, HALF } from '#source/client/views/center';
import { generationsHtml } from '#source/client/views/generation-sections';
import { applyReadingLayout } from '#source/client/views/reading-layout';
import { isGenerationsView } from '#source/client/views/shown-view';
import { revealGenerations } from '#source/client/views/view-motion';

const END_PIXELS = 4;
const INDEX_PIXELS = 70;
const PERSON_PLACE_RATIO = 0.45;
const ringKeyframes = [
  { boxShadow: '0 0 0 0 color-mix(in srgb, var(--color) 70%, transparent)' },
  { boxShadow: '0 0 0 18px transparent' },
];
const target: Target = { level: null, personId: null };

export function renderGenerations(): void {
  applyReadingLayout();
  target.level = null;
  readingPane().innerHTML = generationsHtml();
  const line = lineOf(target.personId) ?? lineOf(viewState.rootId);
  target.personId = null;
  if (line != null) {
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

function flyToLine(line: HTMLElement): void {
  const pane = readingPane();
  const area = pane.getBoundingClientRect();
  pane.scrollTop +=
    centerOf(line.getBoundingClientRect()).y - area.top - area.height * PERSON_PLACE_RATIO;
  target.level = line.closest<HTMLElement>('.generation')?.dataset.level ?? null;
  markGeneration();
  if (!isMotionReduced()) {
    line
      .querySelector('.monogram')
      ?.animate(ringKeyframes, { delay: 520, duration: 1100, easing: 'ease-out', iterations: 2 });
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
  const level = currentSection(pane)?.dataset.level;
  for (const link of pane.querySelectorAll<HTMLElement>('.generation-link')) {
    const isHere = level != null && link.dataset.generationLink === level;
    if (isHere && link.getAttribute('aria-current') !== 'true') {
      showLink(link);
    }
    link.setAttribute('aria-current', String(isHere));
  }
}

function showLink(link: HTMLElement): void {
  const index = link.parentElement;
  index?.scrollTo({
    behavior: 'smooth',
    left: link.offsetLeft - index.clientWidth * HALF + link.offsetWidth * HALF,
  });
}

type Target = { level: string | null; personId: string | null };
