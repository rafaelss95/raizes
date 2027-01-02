import type { ReactNode } from 'react';
import { useViewState } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { ViewId } from '#source/client/app/view-state';
import { messageState } from '#source/client/controls/message-state';
import { hideToast, undoFromNotice } from '#source/client/controls/messages';
import { PageMessage } from '#source/client/design-system/page-message';
import { TooltipScreen } from '#source/client/features/messages/tooltip-screen';
import { viewCopy } from '#source/client/texts/view-texts';

export function HintScreen(): ReactNode {
  const { isHintShown } = useStore(messageState);
  const isFan = useViewState(({ view }) => view === ViewId.FAN);
  return (
    <PageMessage.Hint isShown={isHintShown}>
      {isFan ? viewCopy.fanHint : viewCopy.treeHint}
    </PageMessage.Hint>
  );
}

export function MessagesScreen(): ReactNode {
  const { notice, toast } = useStore(messageState);
  return (
    <>
      <PageMessage.Toast isShown={toast.isShown} onPress={hideToast}>
        {toast.text}
      </PageMessage.Toast>
      <PageMessage.Notice
        isShown={notice.isShown}
        onUndo={notice.undo == null ? null : undoFromNotice}
        undoText={notice.undoLabel}
      >
        {notice.text}
      </PageMessage.Notice>
      <TooltipScreen />
    </>
  );
}
