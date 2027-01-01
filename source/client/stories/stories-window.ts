import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import {
  discoveriesHtml,
  discoveryTopicsHtml,
  shownTab,
} from '#source/client/discoveries/discoveries-markup';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { branchesHtml, storiesTabsHtml, storyHtml } from '#source/client/stories/stories-markup';
import { discoveriesValue, StoriesTab, storiesPlace } from '#source/client/stories/stories-tabs';
import { closeSheet, showSheet, startSheet } from '#source/client/windows/sheet';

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
    case StoriesTab.BRANCHES:
      showBranch(subject);
      break;
    case StoriesTab.DISCOVERIES:
      showDiscoveries(subject);
      break;
  }
}

function showBranch(wanted: string): void {
  const { branches } = family();
  const chosen = branches.find(({ id }) => id === wanted) ?? branches.at(0);
  const branchId = chosen?.id ?? '';
  showSheet(sheet, wanted);
  showContent(storiesTabsHtml(StoriesTab.BRANCHES) + branchesHtml(branchId), storyHtml(branchId));
}

function showContent(tabs: string, body: string): void {
  tabsElement().innerHTML = tabs;
  elementOf('stories-body', HTMLElement).innerHTML = body;
}

function showDiscoveries(wanted: string): void {
  const chosen = shownTab(wanted);
  const chosenName: string = chosen;
  showSheet(sheet, discoveriesValue(chosenName === wanted ? wanted : ''));
  showContent(
    storiesTabsHtml(StoriesTab.DISCOVERIES) + discoveryTopicsHtml(chosen),
    discoveriesHtml(chosen),
  );
}

function tabsElement(): HTMLElement {
  return elementOf('stories-tabs', HTMLElement);
}
