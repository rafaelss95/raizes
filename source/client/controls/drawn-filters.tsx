import { registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { noop } from '#source/client/design-system/noop';
import { FiltersScreen } from '#source/client/features/filters/filters-screen';
import { elementOf } from '#source/client/page/dom';

export function startDrawnFilters(): void {
  registerPageActions({ showFilters: noop });
  showIn(elementOf('filters-place', HTMLElement), <FiltersScreen />);
}
