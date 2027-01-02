import { loadParts } from '#source/client/app/lazy-parts';
import { messages } from '#source/client/app/surface-parts';
import { ignoreFailure } from '#source/client/controls/elements';
import { messageState } from '#source/client/controls/message-state';

export function drawFirstMessage(): void {
  const stop = messageState.subscribe(() => {
    const { isHintShown, notice, toast } = messageState.current();
    if (isHintShown || notice.isShown || toast.isShown) {
      stop();
      loadParts([messages]).catch(ignoreFailure);
    }
  });
}
