import { isHidden } from '#source/client/controls/elements';
import { elementOf, isPhone } from '#source/client/page/dom';

const LOCK_CLASS = 'scroll-locked';
const lockProperties = { left: '0', overflow: 'hidden', position: 'fixed' };
const lockingWindowIds = [
  'alerts-modal',
  'archive-modal',
  'book-modal',
  'calendar-modal',
  'confirm-modal',
  'correction-modal',
  'dates-modal',
  'edit-modal',
  'export-modal',
  'glossary-modal',
  'history-modal',
  'hypothesis-modal',
  'kinship-modal',
  'maintenance-modal',
  'origins-modal',
  'people-modal',
  'photo-modal',
  'progress-modal',
  'proposal-modal',
  'questions-modal',
  'recollection-modal',
  'report-modal',
  'search-modal',
  'stories-modal',
  'suggestion-modal',
  'suggestions-modal',
  'unlink-modal',
  'week-summary-modal',
] as const;
const screens = { openCount: 0 };
let lockedScrollTop: number | null = null;

export function coverPage(openCount: number): void {
  screens.openCount = openCount;
  syncScrollLock();
}

export function isScrollLocked(): boolean {
  return lockedScrollTop != null;
}

export function startScrollLock(): void {
  const observer = new MutationObserver(syncScrollLock);
  for (const id of ['person-panel', ...lockingWindowIds]) {
    observer.observe(elementOf(id, HTMLElement), {
      attributeFilter: ['class', 'hidden'],
      attributes: true,
    });
  }
  addEventListener('resize', syncScrollLock);
  syncScrollLock();
}

export function syncScrollLock(): void {
  const shouldLock = isPageCovered();
  if (shouldLock && lockedScrollTop == null) {
    lockPage();
  } else if (!shouldLock && lockedScrollTop != null) {
    unlockPage(lockedScrollTop);
  }
}

function isPageCovered(): boolean {
  return (
    screens.openCount > 0 ||
    lockingWindowIds.some((id) => !isHidden(elementOf(id, HTMLElement))) ||
    (isPhone() && !isHidden(elementOf('person-panel', HTMLElement)))
  );
}

function lockPage(): void {
  const gutter = `${String(innerWidth - document.body.offsetWidth)}px`;
  const scrollTop = scrollY;
  lockedScrollTop = scrollTop;
  document.documentElement.classList.add(LOCK_CLASS);
  Object.assign(document.body.style, lockProperties, {
    right: gutter,
    top: `${String(-scrollTop)}px`,
    width: `calc(100% - ${gutter})`,
  });
}

function unlockPage(scrollTop: number): void {
  lockedScrollTop = null;
  document.documentElement.classList.remove(LOCK_CLASS);
  for (const property of [...Object.keys(lockProperties), 'right', 'top', 'width']) {
    document.body.style.removeProperty(property);
  }
  scrollTo({ behavior: 'instant', left: 0, top: scrollTop });
}
