import type { ReactNode } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { useFamily, useViewState } from '#source/client/app/use-page-state';
import { WindowHeight } from '#source/client/design-system/window';
import { ancestorOrigins, findOrigin } from '#source/client/family/ancestor-origins';
import { PageWindow } from '#source/client/features/common/page-window';
import { OriginPeople } from '#source/client/features/origins/origin-people';
import { OriginSummary } from '#source/client/features/origins/origin-summary';
import { windowTitles } from '#source/client/texts/window-titles';

export function OriginsScreen({ onClose, value }: ScreenProps): ReactNode {
  useFamily();
  const rootId = useViewState((state) => state.rootId);
  const origins = ancestorOrigins(rootId);
  const place = findOrigin(origins, value);
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      onTitlePress={place == null ? undefined : (): void => openPlace('')}
      title={windowTitles.origins}
    >
      {place == null ? (
        <OriginSummary onOpen={openPlace} origins={origins} rootId={rootId} />
      ) : (
        <OriginPeople onLeave={onClose} place={place} rootId={rootId} />
      )}
    </PageWindow>
  );
}

function openPlace(key: string): void {
  showWindow(WindowName.ORIGINS, key);
}
