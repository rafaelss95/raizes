import type { ReactNode } from 'react';
import { pageAction } from '#source/client/app/page-actions';
import { PageSlot } from '#source/client/app/page-slots';
import { useStore } from '#source/client/app/use-store';
import { fullScreenState, toggleFullScreen } from '#source/client/controls/full-screen';
import { toggleLegend } from '#source/client/controls/legend-popup';
import { legendState } from '#source/client/controls/legend-state';
import {
  FullScreenPlace,
  TreeControls,
  TreeTool,
} from '#source/client/design-system/tree-controls';
import { SlotContent } from '#source/client/features/page-shell/slot-content';
import { fullScreenCopy } from '#source/client/texts/controls-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { showWholeTree, toggleEveryLimb } from '#source/client/tree/canopy';
import { limbsState } from '#source/client/tree/limbs-state';
import { zoomIn, zoomOut } from '#source/client/tree/pointer';

export function ReadingTools(): ReactNode {
  return <FullScreenButton place={FullScreenPlace.READING} />;
}

export function TreeTools(): ReactNode {
  const { areAbsent, text } = useStore(limbsState);
  const { isOpen } = useStore(legendState);
  return (
    <>
      <TreeControls.Root>
        <TreeControls.Limbs isDisabled={areAbsent} onPress={toggleEveryLimb}>
          {text}
        </TreeControls.Limbs>
        <TreeControls.Tool
          label={pageShellTexts.centerTree}
          onPress={() => pageAction('focusRoot')()}
          tool={TreeTool.AIM}
        />
        <TreeControls.Tool
          label={pageShellTexts.zoomOut}
          onPress={zoomOut}
          sign={pageShellTexts.minusSign}
          tool={TreeTool.FURTHER}
        />
        <TreeControls.Tool
          label={pageShellTexts.zoomIn}
          onPress={zoomIn}
          sign={pageShellTexts.plusSign}
          tool={TreeTool.CLOSER}
        />
        <TreeControls.Tool
          label={pageShellTexts.frameTree}
          onPress={showWholeTree}
          tool={TreeTool.FIT}
        />
        <FullScreenButton place={FullScreenPlace.TREE} />
      </TreeControls.Root>
      <TreeControls.Legend
        isOpen={isOpen}
        onPress={toggleLegend}
        popup={<SlotContent name={PageSlot.LEGEND} />}
      >
        {pageShellTexts.legend}
      </TreeControls.Legend>
    </>
  );
}

function FullScreenButton({ place }: FullScreenButtonProps): ReactNode {
  const isEntered = useStore(fullScreenState);
  return (
    <TreeControls.FullScreen
      isPressed={isEntered}
      label={isEntered ? fullScreenCopy.leave : fullScreenCopy.enter}
      onPress={toggleFullScreen}
      place={place}
    />
  );
}

type FullScreenButtonProps = { place: FullScreenPlace };
