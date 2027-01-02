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
import { isHidden } from '#source/client/controls/elements';
import { brazilianDay } from '#source/client/family-dates/brazilian-day';
import { dateDetailsHtml } from '#source/client/family-dates/date-details-html';
import { dateKindFilter } from '#source/client/family-dates/date-kind-filter';
import { dateGroupsHtml, dateList } from '#source/client/family-dates/dates-html';
import {
  chosenGroup,
  chosenKinds,
  DateGroup,
  everyDate,
  todayCount,
} from '#source/client/family-dates/family-dates';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { dropLeaves } from '#source/client/motion/falling-leaves';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { todayCountText } from '#source/client/texts/birthdays-texts';
import { GrowingList } from '#source/client/windows/growing-list';
import { startDismissal } from '#source/client/windows/window-dismissal';

const LAST_ENTRANCE_IN_MILLISECONDS = 520;
const LEAF_COUNT = 42;
const PART_LENGTH = 2;
const STEP_IN_MILLISECONDS = 45;
const growing = new GrowingList(datesList);
const shown: ShownDates = { filter: everyDate };
const kindPanel = dateKindFilter(
  () => shown.filter.kinds,
  (kinds) => showDates(chosenKinds(kinds)),
);

export function startDates(): void {
  const windowElement = datesWindow();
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
  datesGroups().addEventListener('click', onGroupClick);
  elementOf('dates-calendar', HTMLElement).addEventListener('click', () =>
    pageAction('openCalendar')(),
  );
  elementOf('timeline-opener', HTMLElement).addEventListener('click', () =>
    pageAction('openTimeline')(),
  );
  startDismissal(windowElement, closeDates);
  announceToday(new Date());
}

export function closeDates(): void {
  datesWindow().hidden = true;
  closedWindow(WindowName.DATES);
}

export function dayKey(date: Date): string {
  const parts = [date.getMonth() + 1, date.getDate()];
  const [month, day] = parts.map((part) => String(part).padStart(PART_LENGTH, '0'));
  return [date.getFullYear(), month, day].join('-');
}

function announceToday(now: Date): void {
  const count = todayCount(brazilianDay(now));
  if (count === 0) {
    return;
  }
  elementOf('menu-today', HTMLElement).textContent = todayCountText(count);
  if (storedText(StorageKey.MENU) !== dayKey(now)) {
    elementOf('menu-button', HTMLElement).classList.add('news');
  }
}

function datesWindow(): HTMLElement {
  return elementOf('dates-modal', HTMLElement);
}

function datesGroups(): HTMLElement {
  return elementOf('dates-groups', HTMLElement);
}

function datesList(): HTMLElement {
  return elementOf('dates-body', HTMLElement);
}

function onGroupClick({ target }: Event): void {
  const button = target instanceof Element ? target.closest('button') : null;
  const group = Object.values(DateGroup).find((each) => each === button?.dataset.dateGroup);
  if (group != null) {
    showDates(chosenGroup(group));
    datesGroups().querySelector<HTMLElement>(`[data-date-group="${group}"]`)?.focus();
  }
}

function onListClick({ target }: Event): void {
  const button = target instanceof Element ? target.closest('button') : null;
  if (button == null) {
    return;
  }
  const { byDate, cancel, date } = button.dataset;
  if (date != null) {
    toggleDetails(button, date);
  } else if (byDate != null) {
    openDateForm(datesList(), byDate);
  } else if (cancel != null && button.form != null) {
    closeDateForm(button.form);
  } else {
    openFromDetails(button.dataset);
  }
}

function openDates(): void {
  const windowElement = datesWindow();
  const list = datesList();
  windowElement.hidden = false;
  openedWindow(WindowName.DATES);
  shown.filter = everyDate;
  kindPanel.draw();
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
  const box = windowElement.querySelector<HTMLElement>('.list-box');
  if (box != null && list.querySelector('.figure') != null) {
    dropLeaves(box, LEAF_COUNT);
  }
}

function openFromDetails({ document: documentId, goToPerson }: DOMStringMap): void {
  if (goToPerson != null) {
    closeDates();
    pageAction('openPerson')(goToPerson);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId);
  }
}

function showDates(filter: DateFilter): void {
  const now = brazilianDay(new Date());
  shown.filter = filter;
  datesGroups().innerHTML = dateGroupsHtml(filter.group);
  elementOf('dates-kinds', HTMLElement).hidden = [DateGroup.BIRTHDAYS].includes(filter.group);
  kindPanel.sync();
  growing.draw(dateList(now, filter));
  datesList().scrollTop = 0;
}

function toggleDetails(button: HTMLElement, key: string): void {
  const details = button.parentElement?.querySelector<HTMLElement>('.date-details');
  if (details == null) {
    return;
  }
  const isOpening = isHidden(details);
  const html = isOpening ? dateDetailsHtml(key, brazilianDay(new Date())) : null;
  details.innerHTML = html ?? '';
  details.hidden = !isOpening;
  button.setAttribute('aria-expanded', String(isOpening));
  if (isOpening) {
    button.parentElement?.scrollIntoView({
      behavior: isMotionReduced() ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }
}

type ShownDates = { filter: DateFilter };
