import type { ReactNode } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { useViewState } from '#source/client/app/use-page-state';
import { WindowHeight, WindowLayer } from '#source/client/design-system/window';
import { WindowFocus } from '#source/client/design-system/window-shell';
import { ExportScreen, exportScreenOrNull } from '#source/client/export/export-screens';
import { PageWindow } from '#source/client/features/common/page-window';
import { useWrittenFile } from '#source/client/features/common/use-written-file';
import { ExportOptions } from '#source/client/features/export/export-options';
import { ImageBody } from '#source/client/features/export/image-body';
import { ImageFoot } from '#source/client/features/export/image-foot';
import { PrintBody } from '#source/client/features/export/print-body';
import { SaveFile } from '#source/client/features/export/save-file';
import { TreeFileBody } from '#source/client/features/export/tree-file-body';
import { usePrintSource } from '#source/client/features/export/use-print-source';
import { useShareCard } from '#source/client/features/export/use-share-card';
import { useTreeSource } from '#source/client/features/export/use-tree-source';
import { openingPersonId } from '#source/client/scenes/opening/opening-film';
import { exportOptionTexts } from '#source/client/texts/export-window-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { printTexts } from '#source/client/texts/print-texts';

const back = {
  label: pageCopy.exportBack,
  onPress: (): void => showWindow(WindowName.EXPORT, ExportScreen.HOME),
};
const saveTexts = { ready: pageCopy.saveExport, working: pageCopy.saveExport };
const printSaveTexts = { ready: printTexts.save, working: printTexts.saving };
const titles = {
  [ExportScreen.FILE]: exportOptionTexts[ExportScreen.FILE].name,
  [ExportScreen.HOME]: pageCopy.exportTree,
  [ExportScreen.IMAGE]: exportOptionTexts[ExportScreen.IMAGE].name,
  [ExportScreen.PRINT]: exportOptionTexts[ExportScreen.PRINT].name,
} satisfies Record<ExportScreen, string>;

export function ExportWindow({ onClose, value }: ScreenProps): ReactNode {
  const screen = exportScreenOrNull(value) ?? ExportScreen.HOME;
  const rootId = useViewState((state) => state.rootId);
  const openingId = openingPersonId();
  const isImage = screen === ExportScreen.IMAGE;
  const card = useShareCard(isImage ? (openingId ?? rootId) : null, onClose);
  const treeSource = useTreeSource(screen === ExportScreen.FILE);
  const printSource = usePrintSource(screen === ExportScreen.PRINT);
  const { file } = useWrittenFile(treeSource ?? printSource);
  const isFirst = screen === ExportScreen.HOME || openingId != null;
  const parts = {
    [ExportScreen.FILE]: {
      body: <TreeFileBody />,
      foot: <SaveFile file={file} texts={saveTexts} />,
    },
    [ExportScreen.HOME]: { body: <ExportOptions onClose={onClose} />, foot: null },
    [ExportScreen.IMAGE]: { body: <ImageBody card={card} />, foot: <ImageFoot card={card} /> },
    [ExportScreen.PRINT]: {
      body: <PrintBody />,
      foot: <SaveFile file={file} texts={printSaveTexts} />,
    },
  } satisfies Record<ExportScreen, ScreenParts>;
  return (
    <PageWindow
      back={isFirst ? undefined : back}
      focus={WindowFocus.HELD}
      foot={parts[screen].foot}
      height={WindowHeight.STEADY}
      layer={WindowLayer.TOP}
      title={titles[screen]}
    >
      {parts[screen].body}
    </PageWindow>
  );
}

type ScreenParts = { body: ReactNode; foot: ReactNode };
