import type { ReactNode } from 'react';
import { useLayoutEffect, useMemo } from 'react';
import type { WindowName } from '#source/client/app/open-windows';
import type { CloseGuard } from '#source/client/design-system/window-frame';
import type { WindowScreen } from '#source/client/windows/window-screens';
import { closeWindow } from '#source/client/app/open-windows';
import { showIn } from '#source/client/app/react-root';
import { useOpenWindows } from '#source/client/app/use-page-state';
import { useStore, useStoreValue } from '#source/client/app/use-store';
import { LeavingParts, MotionFeatures } from '#source/client/design-system/motion-scope';
import { WindowFrameProvider } from '#source/client/design-system/window-frame';
import { elementOf } from '#source/client/page/dom';
import { coverPage } from '#source/client/windows/scroll-lock';
import {
  guardWindow,
  instantWindows,
  sceneNames,
  screens,
} from '#source/client/windows/window-screens';

const windowLayer = (
  <MotionFeatures>
    <WindowLayer />
  </MotionFeatures>
);

export function startWindowLayer(): void {
  showIn(elementOf('windows', HTMLElement), windowLayer);
}

function WindowLayer(): ReactNode {
  const openWindows = useOpenWindows();
  const registered = useStore(screens);
  const shown = [...openWindows].flatMap(([name, value], order) => {
    const screen = registered.get(name);
    return screen == null ? [] : [{ name, order, screen, value }];
  });
  const coverCount = shown.filter(({ name }) => !sceneNames.has(name)).length;
  useLayoutEffect(() => coverPage(coverCount), [coverCount]);
  return (
    <LeavingParts>
      {shown.map(({ name, order, screen, value }) => (
        <ScreenFrame key={name} name={name} order={order} screen={screen} value={value} />
      ))}
    </LeavingParts>
  );
}

function ScreenFrame({ name, order, screen: Screen, value }: ScreenFrameProps): ReactNode {
  const isInstant = useStoreValue(instantWindows, (names) => names.has(name));
  const frame = useMemo(
    () => ({
      guard: (canClose: CloseGuard): void => guardWindow(name, canClose),
      isInstant,
      name,
      onClose: (): void => closeWindow(name),
      order,
      value,
    }),
    [isInstant, name, order, value],
  );
  const content = useMemo(
    () => <Screen onClose={() => closeWindow(name)} value={value} />,
    [Screen, name, value],
  );
  return <WindowFrameProvider value={frame}>{content}</WindowFrameProvider>;
}

type ScreenFrameProps = { name: WindowName; order: number; screen: WindowScreen; value: string };
