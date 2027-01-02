import { closeWindow, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';

export function openPersonFromStories(personId: string): void {
  closeWindow(WindowName.STORIES);
  pageAction('openPerson')(personId);
}

export function openStories(value: string): void {
  showWindow(WindowName.STORIES, value);
}
