import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/empty-note.css';

export function EmptyNote(props: EmptyNoteProps): ReactNode {
  return (
    <Words className="empty-note" part="empty" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

type EmptyNoteProps = { children: string };
