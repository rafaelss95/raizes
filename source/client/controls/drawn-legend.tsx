import { showIn } from '#source/client/app/react-root';
import { LegendScreen } from '#source/client/features/legend/legend-screen';
import { elementOf } from '#source/client/page/dom';

export function startDrawnLegend(): void {
  showIn(elementOf('legend-place', HTMLElement), <LegendScreen />);
}
