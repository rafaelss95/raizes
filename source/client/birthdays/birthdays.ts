import { StorageKey, storedText } from '#source/client/app/browser-storage';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { birthdaysHtml } from '#source/client/birthdays/birthday-rows';
import {
  closeDateForm,
  keepDigits,
  openDateForm,
  sendDate,
} from '#source/client/birthdays/date-form';
import { upcomingBirthdays } from '#source/client/birthdays/upcoming-birthdays';
import { startDismissal } from '#source/client/dialogs/dialog-dismissal';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { dropLeaves } from '#source/client/motion/falling-leaves';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { todayCountText } from '#source/client/texts/birthdays-texts';

const LAST_ENTRANCE_IN_MILLISECONDS = 520;
const LEAF_COUNT = 42;
const PART_LENGTH = 2;
const STEP_IN_MILLISECONDS = 45;

export function startBirthdays(): void {
  const dialog = birthdaysDialog();
  const list = birthdaysList();
  registerPageActions({ openBirthdays });
  registerWindow(WindowName.BIRTHDAYS, { close: closeBirthdays, open: openBirthdays });
  list.addEventListener('click', onListClick);
  list.addEventListener('input', ({ target }) => {
    if (target instanceof HTMLInputElement && target.closest('.date-fields') != null) {
      keepDigits(target);
    }
  });
  list.addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target instanceof HTMLFormElement) {
      sendDate(event.target);
    }
  });
  startDismissal(dialog, closeBirthdays);
  announceToday(new Date());
}

export function closeBirthdays(): void {
  birthdaysDialog().hidden = true;
  closedWindow(WindowName.BIRTHDAYS);
}

export function dayKey(date: Date): string {
  const parts = [date.getMonth() + 1, date.getDate()];
  const [month, day] = parts.map((part) => String(part).padStart(PART_LENGTH, '0'));
  return [date.getFullYear(), month, day].join('-');
}

function announceToday(now: Date): void {
  const birthdays = upcomingBirthdays(now);
  const todayCount = birthdays.filter(({ remainingDayCount }) => remainingDayCount === 0).length;
  if (todayCount === 0) {
    return;
  }
  elementOf('menu-today', HTMLElement).textContent = todayCountText(todayCount);
  if (storedText(StorageKey.MENU) !== dayKey(now)) {
    elementOf('menu-button', HTMLElement).classList.add('news');
  }
}

function birthdaysDialog(): HTMLElement {
  return elementOf('birthdays-modal', HTMLElement);
}

function birthdaysList(): HTMLElement {
  return elementOf('birthdays-body', HTMLElement);
}

function onListClick({ target }: Event): void {
  const button = target instanceof Element ? target.closest('button') : null;
  const personId = button?.dataset.goToPerson;
  const missingId = button?.dataset.byDate;
  if (personId != null) {
    closeBirthdays();
    pageAction('openPerson')(personId);
  } else if (missingId != null) {
    openDateForm(birthdaysList(), missingId);
  } else if (button?.dataset.cancel != null && button.form != null) {
    closeDateForm(button.form);
  }
}

function openBirthdays(): void {
  const dialog = birthdaysDialog();
  const list = birthdaysList();
  dialog.hidden = false;
  openedWindow(WindowName.BIRTHDAYS);
  list.innerHTML = birthdaysHtml(new Date());
  list.scrollTop = 0;
  if (isMotionReduced()) {
    return;
  }
  for (const [index, element] of list
    .querySelectorAll('.today .figure, .month h3, .birthday')
    .entries()) {
    element.animate(
      [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        delay: Math.min(index * STEP_IN_MILLISECONDS, LAST_ENTRANCE_IN_MILLISECONDS),
        duration: 480,
        easing: SMOOTH_EASING,
        fill: 'backwards',
      },
    );
  }
  const box = dialog.querySelector<HTMLElement>('.list-box');
  if (box != null && list.querySelector('.today') != null) {
    dropLeaves(box, LEAF_COUNT);
  }
}
