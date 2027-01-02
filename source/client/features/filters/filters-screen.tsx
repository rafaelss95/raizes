import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { useStore } from '#source/client/app/use-store';
import { makeRoomForDrawer } from '#source/client/controls/drawer-space';
import { resetFilters } from '#source/client/controls/filter-changes';
import { leaveFilters } from '#source/client/controls/filters-drawer';
import { filtersState } from '#source/client/controls/filters-state';
import { SideDrawer } from '#source/client/design-system/side-drawer';
import { DrawerFields } from '#source/client/features/filters/drawer-fields';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function FiltersScreen(): ReactNode {
  const { closeCount, hasTraits, isAsOpened, isOpen } = useStore(filtersState);
  const closeButton = useRef<HTMLButtonElement>(null);
  const placedOpen = useRef(false);
  useLayoutEffect(() => {
    if (placedOpen.current !== isOpen) {
      placedOpen.current = isOpen;
      makeRoomForDrawer();
    }
  }, [isOpen]);
  return (
    <SideDrawer.Root
      head={{
        closeRef: closeButton,
        closeText: pageCopy.close,
        isResetShown: !isAsOpened,
        label: controlsCopy.filters,
        onClose: leaveFilters,
        onReset: () => {
          resetFilters();
          closeButton.current?.focus({ preventScroll: true });
        },
        resetText: pageCopy.reset,
      }}
      isOpen={isOpen}
    >
      <DrawerFields hasTraits={hasTraits} key={closeCount} />
    </SideDrawer.Root>
  );
}
