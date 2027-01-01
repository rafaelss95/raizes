import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessChange } from '#source/infrastructure/access-log';
import type { Profiles } from '#source/infrastructure/profile-permissions';
import { showStatus, StatusTone } from '#source/client/access/access-shell';
import { ignoreFailure } from '#source/client/controls/elements';
import { accessAnswerTexts } from '#source/client/texts/access-role-texts';

export const opened: OpenedScreen = { screen: null };

async function finishAction(screen: AccessScreen, action: AccessAction): Promise<void> {
  try {
    await action(screen);
  } catch {
    if (isOpen(screen)) {
      showStatus(accessAnswerTexts.failure, StatusTone.FAILURE);
    }
  } finally {
    screen.windowElement.removeAttribute('aria-busy');
  }
}

export function isBusy({ windowElement }: AccessScreen): boolean {
  return windowElement.hasAttribute('aria-busy');
}

export function isOpen(screen: AccessScreen): boolean {
  return opened.screen === screen;
}

export function run(screen: AccessScreen, text: string, action: AccessAction): void {
  if (isBusy(screen)) {
    return;
  }
  screen.windowElement.setAttribute('aria-busy', 'true');
  showStatus(text, StatusTone.NEUTRAL);
  finishAction(screen, action).catch(ignoreFailure);
}

type AccessAction = (screen: AccessScreen) => Promise<void>;

export type AccessScreen = {
  changes: ReadonlyArray<AccessChange>;
  emails: Map<string, AccessEmail>;
  isLoaded: boolean;
  profiles: Profiles;
  shown: string;
  windowElement: HTMLDialogElement;
};

export type ChangeAnswer = { failure: string | null; text: string };

type OpenedScreen = { screen: AccessScreen | null };
