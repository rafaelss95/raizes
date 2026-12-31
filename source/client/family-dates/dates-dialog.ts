import type { DateFilter } from '#source/client/family-dates/family-dates';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import {
  closeDateForm,
  keepDigits,
  openDateForm,
  sendDate,
} from '#source/client/birthdays/date-form';
import { startDismissal } from '#source/client/dialogs/dialog-dismissal';
import { dateFiltersHtml, datesHtml } from '#source/client/family-dates/dates-html';
import {
  chosenGroup,
  chosenKind,
  DateGroup,
  everyDate,
  todayCount,
} from '#source/client/family-dates/family-dates';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { dropLeaves } from '#source/client/motion/falling-leaves';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { todayCountText } from '#source/client/texts/birthdays-texts';

const LAST_ENTRANCE_IN_MILLISECONDS = 520;
const LEAF_COUNT = 42;
const PART_LENGTH = 2;
const STEP_IN_MILLISECONDS = 45;
const shown: ShownDates = { filter: everyDate };

export function startDates(): void {
  const dialog = datesDialog();
  const list = datesList();
  registerPageActions({ openDates });
  registerWindow(WindowName.DATES, { close: closeDates, open: openDates });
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
  datesFilters().addEventListener('click', onFilterClick);
  elementOf('dates-calendar', HTMLElement).addEventListener('click', () => {
    pageAction('openCalendar')();
  });
  startDismissal(dialog, closeDates);
  announceToday(new Date());
}

export function closeDates(): void {
  datesDialog().hidden = true;
  closedWindow(WindowName.DATES);
}

export function dayKey(date: Date): string {
  const parts = [date.getMonth() + 1, date.getDate()];
  const [month, day] = parts.map((part) => String(part).padStart(PART_LENGTH, '0'));
  return [date.getFullYear(), month, day].join('-');
}

function announceToday(now: Date): void {
  const count = todayCount(now);
  if (count === 0) {
    return;
  }
  elementOf('menu-today', HTMLElement).textContent = todayCountText(count);
  if (storedText(StorageKey.MENU) !== dayKey(now)) {
    elementOf('menu-button', HTMLElement).classList.add('news');
  }
}

function datesDialog(): HTMLElement {
  return elementOf('dates-modal', HTMLElement);
}

function datesFilters(): HTMLElement {
  return elementOf('dates-filters', HTMLElement);
}

function datesList(): HTMLElement {
  return elementOf('dates-body', HTMLElement);
}

function onFilterClick({ target }: Event): void {
  const button = target instanceof Element ? target.closest('button') : null;
  const group = Object.values(DateGroup).find((each) => each === button?.dataset.dateGroup);
  const kind = Object.values(FactKind).find((each) => each === button?.dataset.dateKind);
  if (group != null) {
    showDates(chosenGroup(group));
    datesFilters().querySelector<HTMLElement>(`[data-date-group="${group}"]`)?.focus();
  } else if (kind != null) {
    showDates(chosenKind(shown.filter, kind));
    datesFilters().querySelector<HTMLElement>(`[data-date-kind="${kind}"]`)?.focus();
  }
}

function onListClick({ target }: Event): void {
  const button = target instanceof Element ? target.closest('button') : null;
  const personId = button?.dataset.goToPerson;
  const missingId = button?.dataset.byDate;
  if (personId != null) {
    closeDates();
    pageAction('openPerson')(personId);
  } else if (missingId != null) {
    openDateForm(datesList(), missingId);
  } else if (button?.dataset.cancel != null && button.form != null) {
    closeDateForm(button.form);
  }
}

function openDates(): void {
  const dialog = datesDialog();
  const list = datesList();
  dialog.hidden = false;
  openedWindow(WindowName.DATES);
  showDates(everyDate);
  if (isMotionReduced()) {
    return;
  }
  for (const [index, element] of list
    .querySelectorAll('.today .figure, .memory, .month h3, .birthday')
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
  if (box != null && list.querySelector('.figure') != null) {
    dropLeaves(box, LEAF_COUNT);
  }
}

function showDates(filter: DateFilter): void {
  const now = new Date();
  shown.filter = filter;
  datesFilters().innerHTML = dateFiltersHtml(now, filter);
  datesList().innerHTML = datesHtml(now, filter);
  datesList().scrollTop = 0;
}

type ShownDates = { filter: DateFilter };
