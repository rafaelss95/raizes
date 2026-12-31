import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { isHidden } from '#source/client/context-menu/hidden';
import { startDismissal } from '#source/client/dialogs/dialog-dismissal';
import { focusDialog, returnFocus } from '#source/client/dialogs/dialog-focus';
import { pathBetween } from '#source/client/family/kinship-path';
import {
  Slot,
  peopleHtml,
  resultHtml,
  searchHtml,
  slotHtml,
} from '#source/client/kinship-dialog/kinship-html';
import { kinshipPath } from '#source/client/kinship-dialog/kinship-path';
import { copiedKinship } from '#source/client/kinship-dialog/kinship-sentence';
import { SMOOTH_EASING, SPRING_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { kinshipDialogCopy } from '#source/client/texts/kinship-dialog-texts';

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
const pair: KinshipPair = { choosing: null, first: null, second: null };

export function startKinshipDialog(): void {
  const dialog = kinshipDialog();
  const body = kinshipBody();
  registerPageActions({ openKinship });
  registerWindow(WindowName.KINSHIP, { close: closeKinship, open: openPair });
  body.addEventListener('input', ({ target }) => {
    const people = body.querySelector('.person-list');
    if (target instanceof HTMLInputElement && people != null) {
      people.innerHTML = peopleToChoose(target.value);
    }
  });
  body.addEventListener('click', onBodyClick);
  startDismissal(dialog, closeKinship);
  addEventListener('resize', () => {
    if (!isHidden(dialog) && pair.choosing == null) {
      renderKinship();
    }
  });
}

export function closeKinship(): void {
  const dialog = kinshipDialog();
  if (isHidden(dialog)) {
    return;
  }
  dialog.hidden = true;
  closedWindow(WindowName.KINSHIP);
  returnFocus(dialog);
}

function animateResult(result: Element): void {
  for (const [index, element] of result.querySelectorAll('.sentence, .return-kinship').entries()) {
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
  line.setAttribute('pathLength', '1');
  line.animate(
    [
      { strokeDasharray: '1 1', strokeDashoffset: line.dataset.reversed === 'true' ? '-1' : '1' },
      { strokeDasharray: '1 1', strokeDashoffset: '0' },
    ],
    {
      delay: timing.lineDelay + numberFrom(line.dataset.step) * timing.step,
      duration: timing.line,
      easing: 'cubic-bezier(.5,0,.3,1)',
      fill: 'backwards',
    },
  );
}

function choosePerson(id: string): void {
  const { choosing } = pair;
  if (choosing == null) {
    return;
  }
  pair[choosing] = id;
  pair.choosing = emptySlot();
  renderKinship();
  focusSlot(pair.choosing ?? choosing);
}

function chooseSlot(slot: Slot): void {
  const isClosing = pair.choosing === slot && emptySlot() == null;
  pair.choosing = isClosing ? null : slot;
  renderKinship();
  focusSlot(slot);
}

function copyKinship(): void {
  if (pair.first == null || pair.second == null) {
    return;
  }
  copySentence(copiedKinship(pair.first, pair.second)).catch(() => {
    pageAction('showNotice')(kinshipDialogCopy.copyFailure);
  });
}

async function copySentence(sentence: string): Promise<void> {
  await navigator.clipboard.writeText(sentence);
  pageAction('showNotice')(kinshipDialogCopy.copied);
}

function emptySlot(): Slot | null {
  if (pair.first == null) {
    return Slot.FIRST;
  }
  return pair.second == null ? Slot.SECOND : null;
}

function focusSlot(slot: Slot): void {
  kinshipBody()
    .querySelector<HTMLElement>(`[data-choose="${slot}"]`)
    ?.focus({ preventScroll: true });
}

function kinshipBody(): HTMLElement {
  return elementOf('kinship-body', HTMLElement);
}

function kinshipDialog(): HTMLElement {
  return elementOf('kinship-modal', HTMLElement);
}

function onBodyClick({ target }: Event): void {
  const button = target instanceof Element ? target.closest('button') : null;
  const slot = Object.values(Slot).find((name) => name === button?.dataset.choose);
  const { goToPerson, person } = button?.dataset ?? {};
  if (slot != null) {
    chooseSlot(slot);
  } else if (person != null) {
    choosePerson(person);
  } else if (goToPerson != null) {
    closeKinship();
    pageAction('openPerson')(goToPerson);
  } else if (button?.dataset.element === 'copy-kinship') {
    copyKinship();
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
  Object.assign(pair, { first, second });
  pair.choosing = emptySlot();
  const dialog = kinshipDialog();
  dialog.hidden = false;
  renderKinship();
  focusDialog(dialog);
}

function peopleToChoose(search: string): string {
  const { choosing } = pair;
  const isFirst = choosing === Slot.FIRST;
  const other = isFirst ? pair.second : pair.first;
  return peopleHtml(search, other, choosing == null ? null : pair[choosing]);
}

function renderKinship(): void {
  const chosen = [pair.first, pair.second].filter((id) => id != null);
  openedWindow(WindowName.KINSHIP, chosen.join(VALUE_SEPARATOR));
  const body = kinshipBody();
  const slots = Object.values(Slot).map((slot) =>
    slotHtml(slot, pair[slot], pair.choosing === slot),
  );
  body.innerHTML = `<div class="choices">${slots.join('')}</div>${restHtml(body.clientWidth) ?? ''}`;
  body.scrollTop = 0;
  const result = body.querySelector('.result');
  if (result != null && !isMotionReduced()) {
    animateResult(result);
  }
}

function restHtml(width: number): string | null {
  if (pair.choosing != null) {
    return searchHtml(peopleToChoose(''));
  }
  if (pair.first == null || pair.second == null) {
    return null;
  }
  const steps = pathBetween(pair.first, pair.second);
  return resultHtml(
    pair.first,
    pair.second,
    kinshipPath(steps, width / textScale() - SIDE_PADDING_IN_PIXELS),
  );
}

type Chosen = { choosing: Slot | null };

type KinshipPair = Chosen & Record<Slot, string | null>;
