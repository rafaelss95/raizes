import { pageAction } from '#source/client/app/page-actions';
import { setMenuOpen } from '#source/client/controls/menu-page';
import { elementOf } from '#source/client/page/dom';
import { welcomeVisitor } from '#source/client/tour/tour-memory';

const openers = new Map<string, () => void>([
  ['about', (): void => pageAction('openAbout')()],
  ['access', (): void => pageAction('openAccess')()],
  ['alerts', (): void => pageAction('openAlerts')()],
  ['appearance', (): void => pageAction('openAppearance')()],
  ['archive', (): void => pageAction('openArchive')()],
  ['backups', (): void => pageAction('openBackups')()],
  ['dates', (): void => pageAction('openDates')()],
  ['book', (): void => pageAction('openBook')()],
  ['dots', (): void => pageAction('openDots')()],
  ['export', (): void => pageAction('openExport')()],
  ['failures', (): void => pageAction('openFailures')()],
  ['glossary', (): void => pageAction('openGlossary')()],
  ['history', (): void => pageAction('openHistory')()],
  ['lives', (): void => pageAction('openLives')()],
  ['origins', (): void => pageAction('openOrigins')()],
  ['paths', (): void => pageAction('showPaths')(welcomeVisitor)],
  ['people', (): void => pageAction('openPeople')()],
  ['presentation', (): void => pageAction('showOpening')(pageAction('openTour'))],
  ['progress', (): void => pageAction('openProgress')()],
  ['proposal', (): void => pageAction('openProposal')()],
  ['questions', (): void => pageAction('openQuestions')()],
  ['recollection', (): void => pageAction('openRecollection')()],
  ['start', (): void => pageAction('openStartPicker')()],
  ['stories', (): void => pageAction('openStories')()],
  ['suggestions', (): void => pageAction('openSuggestions')()],
  ['week-summary', (): void => pageAction('openWeekSummary')()],
]);

export function chooseMenuItem(name: string): void {
  setMenuOpen(false);
  focusMenuButton();
  openers.get(name)?.();
}

export function focusMenuButton(): void {
  elementOf('menu-button', HTMLElement).focus({ preventScroll: true });
}
