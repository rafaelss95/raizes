import type { ReactNode } from 'react';
import '#source/client/design-system/empty-note.css';

export function EmptyNote(props: EmptyNoteProps): ReactNode {
  return (
    <p className="empty-note" data-part="empty">
      {props.children}
    </p>
  );
}

type EmptyNoteProps = { children: string };
