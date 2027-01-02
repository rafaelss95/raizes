import type { ReactNode } from 'react';
import { showIn } from '#source/client/app/react-root';
import { useStore } from '#source/client/app/use-store';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { QuestionWindow } from '#source/client/design-system/question-window';
import { elementOf } from '#source/client/page/dom';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  discardForm,
  discardStore,
  keepEditing,
} from '#source/client/windows/discard-confirmation';

export function startDiscardQuestion(): void {
  showIn(elementOf('discard', HTMLElement), <DiscardQuestion />);
}

function DiscardQuestion(): ReactNode {
  const discard = useStore(discardStore);
  return (
    <MotionScope>
      {discard == null ? null : (
        <QuestionWindow
          acceptText={pageCopy.discard}
          onAccept={discardForm}
          onRefuse={keepEditing}
          refuseText={pageCopy.cancel}
          text={pageCopy.discardText}
          title={pageCopy.discardTitle}
        />
      )}
    </MotionScope>
  );
}
