import '#source/client/styles/timeline.css';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { isHidden } from '#source/client/context-menu/hidden';
import { showPerson } from '#source/client/context-menu/show-person';
import { SPRING_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import {
  drawTimeline,
  followTimeline,
  timelineRoot,
  timelineScroll,
  timelineYears,
} from '#source/client/scenes/timeline/timeline-root';
import { timelineHtml } from '#source/client/scenes/timeline/timeline-rows';

const RESIZE_TOLERANCE = 1;
const state: TimelineState = {
  closing: null,
  focusBeforeOpening: null,
  observer: null,
  request: null,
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

function observeRows(rows: ReadonlyArray<Element>): void {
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
  for (const row of rows) {
    observer.observe(row);
  }
  state.observer = observer;
}

function onKeyDown(event: KeyboardEvent): void {
  const isDocumentOpen = !isHidden(elementOf('document', HTMLElement));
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
  timelineYears().innerHTML = timelineHtml();
  viewer.hidden = false;
  openedWindow(WindowName.TIMELINE);
  timelineScroll().scrollTop = 0;
  drawTimeline();
  viewer.focus({ preventScroll: true });
  const rows = [
    ...timelineYears().querySelectorAll('.fact, .year-label, .years-passed, .timeline-end'),
  ];
  stopObserving();
  if (isMotionReduced()) {
    for (const row of rows) {
      row.classList.add('seen');
    }
    return;
  }
  observeRows(rows);
  viewer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
  growTree(viewer);
}

function redrawResized(): void {
  const root = timelineRoot();
  const { clientWidth } = elementOf('timeline-page', HTMLElement);
  const isDrawn = !isHidden(timelineViewer()) && root.childElementCount > 0;
  if (isDrawn && Math.abs(root.clientWidth - clientWidth) > RESIZE_TOLERANCE) {
    drawTimeline();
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
};
