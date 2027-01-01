import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Face, Faces } from '#source/client/views/faces';
import { pageAction } from '#source/client/app/page-actions';
import { releaseView } from '#source/client/controls/drawer-space';
import { isTreeSearched } from '#source/client/controls/tree-matches';
import { SMOOTH_EASING, SPRING_EASING } from '#source/client/motion/easing';
import { isCanopyView, isDrawingView, readingPane, worldElement } from '#source/client/page/areas';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { animateFromOrigin } from '#source/client/tree/animate-origin';
import { redrawInPlace } from '#source/client/tree/canopy';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { growCanopy } from '#source/client/tree/grow-canopy';
import { applyViewTransform } from '#source/client/tree/viewport';
import { centerOf } from '#source/client/views/center';
import { captureFaces } from '#source/client/views/faces';
import { flyFaces } from '#source/client/views/flying-faces';
import { isFamilyView, isFanView } from '#source/client/views/shown-view';

const ENTRANCE_MILLISECONDS = 1300;
const FLIGHT_MILLISECONDS = 240;
const appearance = { delay: 180, step: 35 };
const fanDelays = { button: 90, families: 620, ring: 55 };
const reveal = { maximum: 420, step: 42 };
const watched: WatchedGroups = { groups: [], observer: null };

export function animateFamily(before: Faces): void {
  const monograms = enterPortrait()?.querySelectorAll<HTMLElement>('.monogram[data-monogram]');
  for (const [index, monogram] of (monograms ?? []).entries()) {
    const departure = before.get(monogram.dataset.monogram ?? '');
    if (departure == null) {
      monogram.animate(
        [
          { opacity: 0, transform: 'scale(.3)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          delay: appearance.delay + index * appearance.step,
          duration: 480,
          easing: SPRING_EASING,
          fill: 'backwards',
        },
      );
    } else {
      moveMonogram(monogram, departure);
    }
  }
}

export function enterView(before: Faces | null = null): void {
  if (isMotionReduced()) {
    return;
  }
  settleDrawing();
  const isFlying = flyFaces(before ?? new Map()) > 0;
  const delay = isFlying ? FLIGHT_MILLISECONDS : 0;
  if (isCanopyView()) {
    growCanopy(delay);
  } else if (isFanView()) {
    unfoldFan(delay);
  } else if (isFamilyView()) {
    enterFamily(isFlying);
  }
}

export function redrawWithMotion(change: () => void): void {
  const before = captureFaces();
  const canopy = currentCanopy();
  change();
  if (canopy == null || !isCanopyView() || isTreeSearched()) {
    releaseView();
    pageAction('render')(true);
    enterView(before);
  } else {
    redrawInPlace(canopy);
    pageAction('updateHighlight')();
  }
}

export function revealGenerations(): void {
  for (const group of watched.groups) {
    watched.observer?.unobserve(group);
  }
  watched.groups = [];
  if (isMotionReduced()) {
    return;
  }
  const pane = readingPane();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) {
          continue;
        }
        observer.unobserve(target);
        revealGroup(target);
      }
    },
    { root: pane },
  );
  watched.groups = [...pane.querySelectorAll('.family-group')];
  watched.observer = observer;
  for (const group of watched.groups) {
    observer.observe(group);
  }
}

function unfoldFan(delayMilliseconds = 0): void {
  for (const slice of worldElement().querySelectorAll<SVGElement>('.fan-slice')) {
    const { angle, ring } = slice.dataset;
    animateFromOrigin(
      slice,
      [
        { opacity: 0, transform: `rotate(${-numberFrom(angle)}deg) scale(.7)` },
        { offset: 0.3, opacity: 1 },
        { opacity: 1, transform: 'none' },
      ],
      { delay: delayMilliseconds + numberFrom(ring) * fanDelays.ring, duration: 1050 },
    );
  }
  const buttons = elementOf('fan-families', HTMLElement).querySelectorAll('.fan-family');
  for (const [index, button] of buttons.entries()) {
    button.animate(
      [
        { opacity: 0, transform: 'translateX(14px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        delay: delayMilliseconds + fanDelays.families + index * fanDelays.button,
        duration: 420,
        easing: SMOOTH_EASING,
        fill: 'backwards',
      },
    );
  }
}

function enterFamily(isFlying: boolean): void {
  if (isFlying) {
    enterPortrait();
  } else {
    animateFamily(new Map());
  }
}

function enterPortrait(): Element | null {
  const portrait = readingPane().querySelector('.portrait');
  portrait?.classList.add('entering');
  setTimeout(() => portrait?.classList.remove('entering'), ENTRANCE_MILLISECONDS);
  return portrait;
}

function moveMonogram(monogram: HTMLElement, { diameter, x, y }: Face): void {
  const bounds = monogram.getBoundingClientRect();
  const center = centerOf(bounds);
  const move = `translate(${x - center.x}px, ${y - center.y}px)`;
  monogram.animate(
    [{ transform: `${move} scale(${diameter / bounds.width})` }, { transform: 'none' }],
    { duration: 680, easing: 'cubic-bezier(.5,0,.1,1)' },
  );
  if (monogram.classList.contains('larger')) {
    const { backgroundColor, color } = getComputedStyle(monogram);
    monogram.animate(
      [
        { backgroundColor: 'transparent', color: backgroundColor },
        { backgroundColor, color },
      ],
      { duration: 560, easing: 'ease-in' },
    );
  }
}

function settleDrawing(): void {
  if (isDrawingView()) {
    applyViewTransform(false);
  }
}

function revealGroup(group: Element): void {
  for (const [index, element] of group.querySelectorAll('.family-group-title, .person').entries()) {
    element.animate(
      [
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        delay: Math.min(index * reveal.step, reveal.maximum),
        duration: 520,
        easing: SMOOTH_EASING,
        fill: 'backwards',
      },
    );
  }
}

type WatchedGroups = { groups: ReadonlyArray<Element>; observer: IntersectionObserver | null };
