import type { WindowName } from '#source/client/app/open-windows';
import type { WindowScreen } from '#source/client/windows/window-screens';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  registerWindow,
} from '#source/client/app/open-windows';
import { startWindowLayer } from '#source/client/windows/window-layer';
import {
  instantWindows,
  mayCloseWindow,
  sceneNames,
  screens,
} from '#source/client/windows/window-screens';

export function registerScene({ close, name, open, screen }: RegisteredScene): void {
  sceneNames.add(name);
  screens.change(new Map(screens.current()).set(name, screen));
  registerWindow(name, { close, open });
  startWindowLayer();
}

export function registerScreen({ canOpen, name, screen }: RegisteredScreen): void {
  screens.change(new Map(screens.current()).set(name, screen));
  registerWindow(name, {
    close: () => {
      if (openWindows().has(name) && mayCloseWindow(name)) {
        instantWindows.change(new Set());
        closedWindow(name);
      }
    },
    open: (value) => {
      if (canOpen?.(value) !== false) {
        openedWindow(name, value);
      }
    },
  });
  startWindowLayer();
}

export function takePlaceOf(name: WindowName, other: WindowName): void {
  closeWindow(other);
  instantWindows.change(new Set([name, other]));
}

type RegisteredScene = {
  close: () => void;
  name: WindowName;
  open: () => void;
  screen: WindowScreen;
};

type RegisteredScreen = {
  canOpen?: (value: string) => boolean;
  name: WindowName;
  screen: WindowScreen;
};
