import type { ReactNode } from 'react';
import '#source/client/design-system/message-note.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function MessageNote(props: MessageNoteProps): ReactNode {
  return (
    <div className="message-note">
      <Words tag={WordsTag.NAME}>{props.author}</Words>
      {props.children}
      <Words className="message-note-text" tag={WordsTag.PARAGRAPH}>
        {props.text}
      </Words>
      {props.hint == null ? null : (
        <Words className="hint message-note-text" tag={WordsTag.PARAGRAPH}>
          {props.hint}
        </Words>
      )}
    </div>
  );
}

type MessageNoteProps = {
  author: string;
  children?: ReactNode;
  hint?: string | undefined;
  text: string;
};
