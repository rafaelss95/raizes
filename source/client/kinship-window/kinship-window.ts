import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { KinshipPair } from '#source/client/kinship-window/kinship-pair';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { pressedButton } from '#source/client/controls/elements';
import { pathBetween } from '#source/client/family/kinship-path';
import {
  peopleToPick,
  resultHtml,
  searchHtml,
  slotHtml,
} from '#source/client/kinship-window/kinship-html';
import {
  addressOf,
  otherPerson,
  pairOf,
  Slot,
  withPerson,
  withSlot,
} from '#source/client/kinship-window/kinship-pair';
import { kinshipPath } from '#source/client/kinship-window/kinship-path';
import { copiedKinship } from '#source/client/kinship-window/kinship-sentence';
import { SMOOTH_EASING, SPRING_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { kinshipSheet } from '#source/client/people/people-sheets';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';
import { GrowingList } from '#source/client/windows/growing-list';
import { takePlaceOfScreen } from '#source/client/windows/mixed-places';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/windows/sheet';

const SIDE_PADDING_IN_PIXELS = 32;
const timing = {
  figure: 480,
  figureDelay: 200,
  glow: 900,
  glowDelay: 300,
  line: 380,
  lineDelay: 280,
  sentence: 480,
  sentenceStep: 90,
  step: 260,
};
const opening: KinshipOpening = { isFromPeople: false };
const shown: ShownPair = { pair: pairOf(null, null) };

export function startKinship(): void {
  const body = kinshipBody();
  registerPageActions({ openKinship, openKinshipPair: openPair });
  startSheet(kinshipSheet, openPair);
  body.addEventListener('input', ({ target }) => {
    if (target instanceof HTMLInputElement) {
      drawPeople(target.value);
    }
  });
  body.addEventListener('click', onBodyClick);
  elementOf('kinship-back', HTMLElement).addEventListener('click', goBack);
  addEventListener('resize', () => {
    if (isSheetOpen(kinshipSheet) && shown.pair.choosing == null) {
      renderKinship();
    }
  });
}

export function closeKinship(): void {
  closeSheet(kinshipSheet);
}

function animateResult(result: Element): void {
  for (const [index, element] of result
    .querySelectorAll('.sentence, .return-kinship, .kin-note')
    .entries()) {
    element.animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        delay: index * timing.sentenceStep,
        duration: timing.sentence,
        easing: SMOOTH_EASING,
        fill: 'backwards',
      },
    );
  }
  for (const line of result.querySelectorAll<SVGPathElement>('path[data-step]')) {
    animateLine(line);
  }
  for (const figure of result.querySelectorAll<HTMLElement>('.path-person')) {
    animateFigure(figure);
  }
}

function animateFigure(figure: HTMLElement): void {
  const delay = timing.figureDelay + numberFrom(figure.dataset.step) * timing.step;
  figure.animate(
    [
      { opacity: 0, transform: 'scale(.3)' },
      { opacity: 1, transform: 'none' },
    ],
    { delay, duration: timing.figure, easing: SPRING_EASING, fill: 'backwards' },
  );
  if (figure.classList.contains('endpoint')) {
    figure
      .querySelector('.monogram')
      ?.animate(
        [
          { boxShadow: '0 0 0 0 color-mix(in srgb, var(--color) 60%, transparent)' },
          { boxShadow: '0 0 0 20px transparent' },
        ],
        { delay: delay + timing.glowDelay, duration: timing.glow, easing: 'ease-out' },
      );
  }
}

function animateLine(line: SVGPathElement): void {
  const delay = timing.lineDelay + numberFrom(line.dataset.step) * timing.step;
  if (line.classList.contains('weak')) {
    line.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay,
      duration: timing.line,
      fill: 'backwards',
    });
    return;
  }
  line.setAttribute('pathLength', '1');
  line.animate(
    [
      { strokeDasharray: '1 1', strokeDashoffset: line.dataset.reversed === 'true' ? '-1' : '1' },
      { strokeDasharray: '1 1', strokeDashoffset: '0' },
    ],
    { delay, duration: timing.line, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'backwards' },
  );
}

function choosePerson(id: string): void {
  const { choosing } = shown.pair;
  if (choosing != null) {
    shown.pair = withPerson(shown.pair, id);
    renderKinship();
    focusSlot(shown.pair.choosing ?? choosing);
  }
}

function chooseSlot(slot: Slot): void {
  shown.pair = withSlot(shown.pair, slot);
  renderKinship();
  focusSlot(slot);
}

function copyKinship(): void {
  const { first, second } = shown.pair;
  if (first == null || second == null) {
    return;
  }
  copySentence(copiedKinship(first, second)).catch(() =>
    pageAction('showNotice')(kinshipWindowCopy.copyFailure),
  );
}

async function copySentence(sentence: string): Promise<void> {
  await navigator.clipboard.writeText(sentence);
  pageAction('showNotice')(kinshipWindowCopy.copied);
}

function focusSlot(slot: Slot): void {
  kinshipBody()
    .querySelector<HTMLElement>(`[data-choose="${slot}"]`)
    ?.focus({ preventScroll: true });
}

function goBack(): void {
  if (opening.isFromPeople) {
    pageAction('returnToPeople')();
  } else {
    pageAction('openPeople')();
  }
}

function kinshipBody(): HTMLElement {
  return elementOf('kinship-body', HTMLElement);
}

function onBodyClick(event: Event): void {
  const button = pressedButton(event);
  const slot = Object.values(Slot).find((name) => name === button?.dataset.choose);
  const { person } = button?.dataset ?? {};
  if (slot != null) {
    chooseSlot(slot);
  } else if (person != null) {
    choosePerson(person);
  } else if (button?.dataset.element === 'copy-kinship') {
    copyKinship();
  } else {
    followLink(button?.dataset ?? {});
  }
}

function followLink({ document: documentId, goTo, goToPerson = goTo }: DOMStringMap): void {
  if (goToPerson != null) {
    closeKinship();
    pageAction('openPerson')(goToPerson);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId);
  }
}

function openKinship(id: string | null): void {
  const isInFamily = viewState.view === ViewId.FAMILY;
  const familyId = isInFamily ? viewState.focusedId : null;
  const personInView = id ?? viewState.selectedId ?? familyId;
  const first = currentStartPersonId();
  showKinship(first, personInView === first ? null : personInView);
}

function openPair(value: string): void {
  const [first = '', second] = value.split(VALUE_SEPARATOR);
  if (first.length === 0) {
    openKinship(null);
  } else {
    showKinship(first, second ?? null);
  }
}

function showKinship(first: string, second: string | null): void {
  shown.pair = pairOf(first, second);
  opening.isFromPeople = openWindows().has(WindowName.PEOPLE);
  if (opening.isFromPeople) {
    takePlaceOfScreen(kinshipSheet, WindowName.PEOPLE);
  }
  renderKinship();
}

function drawPeople(search: string): void {
  const { pair } = shown;
  const chosenId = pair.choosing == null ? null : pair[pair.choosing];
  const list = new GrowingList(() => elementOf('kinship-people', HTMLElement));
  list.draw(peopleToPick(search, otherPerson(pair), chosenId));
}

function renderKinship(): void {
  const { pair } = shown;
  showSheet(kinshipSheet, addressOf(pair));
  const body = kinshipBody();
  const slots = Object.values(Slot).map((slot) =>
    slotHtml(slot, pair[slot], pair.choosing === slot),
  );
  body.innerHTML = `<div class="choices">${slots.join('')}</div>${restHtml(body.clientWidth) ?? ''}`;
  if (pair.choosing != null) {
    drawPeople('');
  }
  const result = body.querySelector('.result');
  if (result != null && !isMotionReduced()) {
    animateResult(result);
  }
}

function restHtml(width: number): string | null {
  const { choosing, first, second } = shown.pair;
  if (choosing != null) {
    return searchHtml();
  }
  if (first == null || second == null) {
    return null;
  }
  const steps = pathBetween(first, second);
  return resultHtml(
    first,
    second,
    kinshipPath(steps, width / textScale() - SIDE_PADDING_IN_PIXELS),
  );
}

type KinshipOpening = { isFromPeople: boolean };

type ShownPair = { pair: KinshipPair };
