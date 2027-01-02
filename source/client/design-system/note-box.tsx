import type { ReactNode } from 'react';
import '#source/client/design-system/note-box.css';

export function NoteBox(props: NoteBoxProps): ReactNode {
  return (
    <div aria-live="polite" className="note-box" data-part={props.part}>
      {props.children}
    </div>
  );
}

type NoteBoxProps = { children: ReactNode; part?: string | undefined };
