import { showIn } from '#source/client/app/react-root';
import { HintScreen, MessagesScreen } from '#source/client/features/messages/messages-screen';
import { elementOf } from '#source/client/page/dom';

export function startDrawnMessages(): void {
  showIn(elementOf('hint', HTMLElement), <HintScreen />);
  showIn(elementOf('messages', HTMLElement), <MessagesScreen />);
}
