import '#source/client/styles/timeline.css';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { isHidden } from '#source/client/context-menu/hidden';
import { showPerson } from '#source/client/context-menu/show-person';
import { SPRING_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import {
  drawRoot,
  drawTimeline,
  followTimeline,
  timelineRoot,
  timelineScroll,
  timelineYears,
} from '#source/client/scenes/timeline/timeline-root';
import { timelineList } from '#source/client/scenes/timeline/timeline-rows';
import { GrowingList } from '#source/client/windows/growing-list';

const RESIZE_TOLERANCE = 1;
const years = new GrowingList(timelineScroll, timelineYears, () => {
  drawRoot(drawnShare());
  watchRows();
});
const state: TimelineState = {
  closing: null,
  focusBeforeOpening: null,
  observer: null,
  request: null,
  yearCount: 1,
};

export function startTimeline(): void {
  registerPageActions({ openTimeline });
  registerWindow(WindowName.TIMELINE, { close: closeTimeline, open: openTimeline });
  timelineScroll().addEventListener('scroll', followScroll, { passive: true });
  elementOf('timeline-close', HTMLElement).addEventListener('click', closeTimeline);
  timelineYears().addEventListener('click', onYearsClick);
  document.addEventListener('keydown', onKeyDown, true);
  new ResizeObserver(redrawResized).observe(timelineScroll());
}

function closeTimeline(): void {
  const viewer = timelineViewer();
  if (isHidden(viewer) || state.closing != null) {
    return;
  }
  closedWindow(WindowName.TIMELINE);
  stopObserving();
  if (isMotionReduced()) {
    emptyTimeline();
  } else {
    const closing = viewer.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 240,
      easing: 'ease-in',
    });
    state.closing = closing;
    closing.addEventListener('finish', () => {
      if (state.closing === closing) {
        emptyTimeline();
      }
    });
  }
  if (state.focusBeforeOpening?.isConnected === true) {
    state.focusBeforeOpening.focus({ preventScroll: true });
  }
}

function drawnShare(): number {
  return timelineYears().querySelectorAll('.timeline-year').length / state.yearCount;
}

function emptyTimeline(): void {
  state.closing = null;
  timelineViewer().hidden = true;
  timelineYears().textContent = '';
  timelineRoot().textContent = '';
}

function followScroll(): void {
  state.request ??= requestAnimationFrame(() => {
    state.request = null;
    if (!isHidden(timelineViewer())) {
      followTimeline();
    }
  });
}

function growTree(viewer: HTMLElement): void {
  for (const limb of viewer.querySelectorAll<SVGElement>('.wood [data-level]')) {
    limb.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 120 + numberFrom(limb.dataset.level) * 130,
      duration: 300,
      easing: 'ease-out',
      fill: 'backwards',
    });
  }
  for (const [index, leaves] of [...viewer.querySelectorAll<SVGElement>('.foliage')].entries()) {
    const [x = '0', y = '0'] = leaves.dataset.origin?.split(' ') ?? [];
    leaves.style.transformOrigin = `${x}px ${y}px`;
    leaves.animate(
      [
        { opacity: 0, transform: 'scale(.2)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        delay: 520 + numberFrom(leaves.dataset.level) * 90 + (index % 9) * 34,
        duration: 620,
        easing: SPRING_EASING,
        fill: 'backwards',
      },
    );
  }
}

function keepFocusInside(event: KeyboardEvent): void {
  const viewer = timelineViewer();
  const buttons = [...viewer.querySelectorAll('button')];
  const [first] = buttons;
  const last = buttons.at(-1);
  const { activeElement } = document;
  const isAtStart = activeElement === viewer || activeElement === first;
  if (event.shiftKey ? isAtStart : activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

function leaveTimeline(): void {
  closeTimeline();
  closeWindow(WindowName.DATES);
}

function rowObserver(): IntersectionObserver {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) {
          continue;
        }
        target.classList.add('seen');
        observer.unobserve(target);
      }
    },
    { root: timelineScroll(), rootMargin: '0px 0px -18% 0px' },
  );
  return observer;
}

function onKeyDown(event: KeyboardEvent): void {
  const isDocumentOpen = openWindows().has(WindowName.DOCUMENT);
  if (isHidden(timelineViewer()) || isDocumentOpen) {
    return;
  }
  switch (event.key) {
    case 'Escape':
      event.stopImmediatePropagation();
      closeTimeline();
      break;
    case 'Tab':
      keepFocusInside(event);
      break;
  }
}

function onYearsClick({ target }: Event): void {
  if (!(target instanceof Element)) {
    return;
  }
  const documentId = target.closest<HTMLElement>('[data-book]')?.dataset.book;
  const personId = target.closest<HTMLElement>('[data-person]')?.dataset.person;
  if (documentId != null) {
    pageAction('openDocument')(documentId);
  } else if (personId != null) {
    leaveTimeline();
    showPerson(personId);
  } else if (target.matches('[data-element="timeline-tell"]')) {
    leaveTimeline();
    pageAction('openSuggestion')(null);
  }
}

function openTimeline(): void {
  const viewer = timelineViewer();
  state.closing = null;
  state.focusBeforeOpening = visibleOpener();
  viewer.hidden = false;
  const sections = timelineList();
  state.yearCount = sections.length;
  years.draw(sections);
  openedWindow(WindowName.TIMELINE);
  timelineScroll().scrollTop = 0;
  drawTimeline(drawnShare());
  viewer.focus({ preventScroll: true });
  stopObserving();
  watchRows();
  if (isMotionReduced()) {
    return;
  }
  viewer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
  growTree(viewer);
}

function redrawResized(): void {
  const root = timelineRoot();
  const { clientWidth } = elementOf('timeline-page', HTMLElement);
  const isDrawn = !isHidden(timelineViewer()) && root.childElementCount > 0;
  if (isDrawn && Math.abs(root.clientWidth - clientWidth) > RESIZE_TOLERANCE) {
    drawTimeline(drawnShare());
  }
}

function stopObserving(): void {
  for (const row of timelineYears().querySelectorAll('*')) {
    state.observer?.unobserve(row);
  }
  state.observer = null;
}

function timelineViewer(): HTMLElement {
  return elementOf('timeline', HTMLElement);
}

function watchRows(): void {
  const rows = timelineYears().querySelectorAll('.fact, .year-label, .years-passed, .timeline-end');
  state.observer ??= rowObserver();
  for (const row of rows) {
    if (isMotionReduced()) {
      row.classList.add('seen');
    } else if (!row.classList.contains('seen')) {
      state.observer.observe(row);
    }
  }
}

function visibleOpener(): HTMLElement | null {
  const { activeElement } = document;
  if (activeElement?.closest('.menu-item') != null) {
    return elementOf('menu-button', HTMLElement);
  }
  return activeElement instanceof HTMLElement ? activeElement : null;
}

type TimelineState = {
  closing: Animation | null;
  focusBeforeOpening: HTMLElement | null;
  observer: IntersectionObserver | null;
  request: number | null;
  yearCount: number;
};
