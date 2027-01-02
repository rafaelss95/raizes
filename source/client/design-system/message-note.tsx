import type { ReactNode } from 'react';
import '#source/client/design-system/message-note.css';

export function MessageNote(props: MessageNoteProps): ReactNode {
  return (
    <div className="message-note">
      <b>{props.author}</b>
      {props.children}
      <p className="message-note-text">{props.text}</p>
      {props.hint == null ? null : <p className="hint message-note-text">{props.hint}</p>}
    </div>
  );
}

type MessageNoteProps = {
  author: string;
  children?: ReactNode;
  hint?: string | undefined;
  text: string;
};
