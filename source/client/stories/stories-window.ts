import '#source/client/styles/discoveries.css';
import '#source/client/styles/stories.css';
import type { ListSection } from '#source/client/windows/growing-list';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import {
  bestList,
  discoveryList,
  discoveryTopicsHtml,
  shownTab,
} from '#source/client/discoveries/discoveries-markup';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { branchesHtml, storiesTabsHtml, storyList } from '#source/client/stories/stories-markup';
import { discoveriesValue, StoriesTab, storiesPlace } from '#source/client/stories/stories-tabs';
import { GrowingList } from '#source/client/windows/growing-list';
import { closeSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const list = new GrowingList(() => elementOf('stories-body', HTMLElement));
const sheet = { element: 'stories-modal', name: WindowName.STORIES };

export function closeStories(): void {
  closeSheet(sheet);
}

export function startStories(): void {
  registerPageActions({ openStories });
  startSheet(sheet, openStories);
  elementOf(sheet.element, HTMLElement).addEventListener('click', onClick);
}

function onClick(event: Event): void {
  const pressed = closestElement(event, '[data-document], [data-go-to-person], [data-stories]');
  const { document: documentId, goToPerson, stories } = pressed?.dataset ?? {};
  if (goToPerson != null) {
    event.preventDefault();
    closeStories();
    pageAction('openPerson')(goToPerson);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId);
  } else if (stories != null) {
    openStories(stories);
    tabsElement().querySelector<HTMLElement>(`[data-stories="${stories}"]`)?.focus();
  }
}

function openStories(wanted = ''): void {
  const { subject, tab } = storiesPlace(wanted);
  switch (tab) {
    case StoriesTab.BEST:
      showBest();
      break;
    case StoriesTab.BRANCHES:
      showBranch(subject);
      break;
    case StoriesTab.DISCOVERIES:
      showDiscoveries(subject);
      break;
  }
}

function showBest(): void {
  const sections = bestList();
  if (sections.length === 0) {
    showBranch('');
    return;
  }
  showSheet(sheet);
  showContent(storiesTabsHtml(StoriesTab.BEST), sections);
}

function showBranch(wanted: string): void {
  const { branches } = family();
  const chosen = branches.find(({ id }) => id === wanted) ?? branches.at(0);
  const branchId = chosen?.id ?? '';
  showSheet(sheet, wanted.length === 0 ? StoriesTab.BRANCHES : wanted);
  showContent(storiesTabsHtml(StoriesTab.BRANCHES) + branchesHtml(branchId), storyList(branchId));
}

function showContent(tabs: string, sections: ReadonlyArray<ListSection>): void {
  tabsElement().innerHTML = tabs;
  list.draw(sections);
}

function showDiscoveries(wanted: string): void {
  const chosen = shownTab(wanted);
  const chosenName: string = chosen;
  showSheet(sheet, discoveriesValue(chosenName === wanted ? wanted : ''));
  showContent(
    storiesTabsHtml(StoriesTab.DISCOVERIES) + discoveryTopicsHtml(chosen),
    discoveryList(chosen),
  );
}

function tabsElement(): HTMLElement {
  return elementOf('stories-tabs', HTMLElement);
}
