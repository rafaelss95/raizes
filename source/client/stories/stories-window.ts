import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { StoriesScreen } from '#source/client/features/stories/stories-screen';
import { storiesValue } from '#source/client/stories/shown-stories';
import { registerScreen } from '#source/client/windows/register-screen';

export function startStories(): void {
  registerPageActions({ openStories: (value = '') => showWindow(WindowName.STORIES, value) });
  registerScreen({ name: WindowName.STORIES, screen: StoriesScreen, shownValue: storiesValue });
}
