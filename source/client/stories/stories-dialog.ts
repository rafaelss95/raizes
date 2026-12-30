import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closeSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { storyHtml, storyTabsHtml } from '#source/client/stories/stories-markup';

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
  const { target } = event;
  const pressed =
    target instanceof Element
      ? target.closest<HTMLElement>('[data-go-to-person], [data-story]')
      : null;
  const { goToPerson, story } = pressed?.dataset ?? {};
  if (goToPerson != null) {
    event.preventDefault();
    closeStories();
    pageAction('openPerson')(goToPerson);
  } else if (story != null) {
    openStories(story);
    tabsElement().querySelector<HTMLElement>(`[data-story="${story}"]`)?.focus();
  }
}

function openStories(wanted = ''): void {
  const { branches } = family();
  const chosen = branches.find(({ id }) => id === wanted) ?? branches.at(0);
  const branchId = chosen?.id ?? '';
  showSheet(sheet, wanted);
  tabsElement().innerHTML = storyTabsHtml(branchId);
  elementOf('stories-body', HTMLElement).innerHTML = storyHtml(branchId);
}

function tabsElement(): HTMLElement {
  return elementOf('stories-tabs', HTMLElement);
}
