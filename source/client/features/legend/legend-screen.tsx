import type { ReactNode } from 'react';
import { useFamily } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { legendState } from '#source/client/controls/legend-state';
import { Legend } from '#source/client/design-system/legend';
import { LegendColors } from '#source/client/features/legend/legend-colors';
import { LegendDates } from '#source/client/features/legend/legend-dates';
import { LegendExample } from '#source/client/features/legend/legend-example';
import { LegendKinship } from '#source/client/features/legend/legend-kinship';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';

const POPUP_ID = 'legend-popup';

export function LegendScreen(): ReactNode {
  const { isOpen } = useStore(legendState);
  const family = useFamily();
  return (
    <Legend.Popup id={POPUP_ID} isOpen={isOpen} label={pageShellTexts.legend}>
      <LegendExample />
      <LegendKinship isGuest={family.isGuest === true} />
      <LegendDates />
      <LegendColors family={family} />
    </Legend.Popup>
  );
}
