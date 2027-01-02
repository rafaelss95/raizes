import type { ReactNode } from 'react';
import { useFamily, useViewState } from '#source/client/app/use-page-state';
import { ViewId } from '#source/client/app/view-state';
import { FilterGroupLook } from '#source/client/design-system/filter-group';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { mapFilterFields } from '#source/client/scenes/map/map-filters';

export function MapFilters(): ReactNode {
  const isShown = useViewState(({ view }) => view === ViewId.MAP);
  return isShown ? <ShownFilters /> : null;
}

function ShownFilters(): ReactNode {
  useFamily();
  useViewState(({ branches }) => branches);
  useViewState(({ traits }) => traits);
  return <FilterFields fields={mapFilterFields()} look={FilterGroupLook.PAGE} />;
}
