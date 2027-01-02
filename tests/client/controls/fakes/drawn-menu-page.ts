import { onTestFinished } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { startDrawnMenu } from '#source/client/controls/drawn-menu';
import { startMenu } from '#source/client/controls/menu';
import { elementOf } from '#source/client/page/dom';
import { answered, settled, showScreenPage } from '#tests/client/windows/screen-page';

export async function openDrawnMenu(): Promise<void> {
  await settled(() => elementOf('menu-button', HTMLElement).click());
}

export async function showDrawnMenu({
  isDrawn = true,
  isStarted = false,
}: DrawnMenuLook = {}): Promise<void> {
  if (!isStarted) {
    showScreenPage();
    await answered(startMenu);
  }
  if (isDrawn) {
    await settled(startDrawnMenu);
    const menu = elementOf('menu', HTMLElement);
    onTestFinished(() => settled(() => leaveRoot(menu)));
  }
}

type DrawnMenuLook = { isDrawn?: boolean; isStarted?: boolean };
