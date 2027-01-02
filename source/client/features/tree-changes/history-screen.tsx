import type { ReactNode } from 'react';
import type { LoadedEntries } from '#source/client/tree-changes/changes-client';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { loadRole } from '#source/client/access/access-client';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useAnswer } from '#source/client/app/use-answer';
import { WindowHeight } from '#source/client/design-system/window';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { PageWindow } from '#source/client/features/common/page-window';
import { HistoryBody } from '#source/client/features/tree-changes/history-body';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { loadTreeHistory } from '#source/client/tree-changes/changes-client';

export function HistoryScreen({ onClose }: ScreenProps): ReactNode {
  const { answer, askAgain, setAnswer } = useAnswer(loadAllowedHistory);
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      isLive
      mark={<AdminBadge />}
      title={pageCopy.treeHistory}
    >
      <HistoryBody
        answer={answer}
        onChange={(entries) => setAnswer({ active: entries, entries, failure: null })}
        onOpenPerson={(id) => {
          onClose();
          pageAction('openPerson')(id);
        }}
        onRetry={askAgain}
        personId={null}
        waitingText={loadingTexts.history}
      />
    </PageWindow>
  );
}

async function loadAllowedHistory(): Promise<LoadedEntries | null> {
  const { failure, permissions } = await loadRole();
  if (failure == null && !permissions.canSeeHistory) {
    closeWindow(WindowName.HISTORY);
    return null;
  }
  return loadTreeHistory();
}
