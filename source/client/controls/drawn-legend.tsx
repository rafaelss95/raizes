import { fillSlot, PageSlot } from '#source/client/app/page-slots';
import { LegendScreen } from '#source/client/features/legend/legend-screen';

export function startDrawnLegend(): void {
  fillSlot(PageSlot.LEGEND, <LegendScreen />);
}
