import type { ReactNode } from 'react';
import type { EditorAccess } from '#source/client/features/tree-changes/editor-access';
import { WaitingArea } from '#source/client/design-system/loading';
import { WindowMessage } from '#source/client/design-system/window-message';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';

export function EditorBody(props: EditorBodyProps): ReactNode {
  const { access, askAgain } = props.editor;
  if (access == null) {
    return <WaitingArea text={props.waitingText} />;
  }
  return access.failure == null ? (
    props.children
  ) : (
    <WindowMessage
      retry={{ label: suggestionsTexts.retry, onPress: askAgain }}
      text={access.failure}
    />
  );
}

type EditorBodyProps = { children: ReactNode; editor: EditorAccess; waitingText: string };
