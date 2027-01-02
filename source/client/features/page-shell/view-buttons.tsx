import type { ReactNode } from 'react';
import { useShownView } from '#source/client/app/use-page-state';
import { ViewId } from '#source/client/app/view-state';
import { ViewIconName } from '#source/client/design-system/view-icon';
import { ViewSwitch } from '#source/client/design-system/view-switch';
import { pageValues } from '#source/client/page/page-values';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { switchView } from '#source/client/views/switch-view';

const views = [
  { icon: ViewIconName.CANOPY, id: ViewId.CANOPY, text: pageShellTexts.canopyView },
  { icon: ViewIconName.CIRCLE, id: ViewId.FAMILY, text: pageShellTexts.familyView },
  { icon: ViewIconName.LIST, id: ViewId.GENERATIONS, text: pageShellTexts.generationsView },
  { icon: ViewIconName.FAN, id: ViewId.FAN, text: pageShellTexts.fanView },
  { icon: ViewIconName.LINES, id: ViewId.LINES, text: pageShellTexts.linesView },
  { icon: ViewIconName.PIN, id: ViewId.MAP, text: pageShellTexts.mapView },
  { icon: ViewIconName.CUBE, id: ViewId.TREE_3D, text: pageShellTexts.tree3DView(pageValues) },
] as const;

export function ViewButtons(): ReactNode {
  return (
    <ViewSwitch
      chosenId={useShownView()}
      label={pageShellTexts.view}
      onChoose={(view) => switchView(view)}
      views={views}
    />
  );
}
