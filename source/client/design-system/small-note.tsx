import type { ReactNode } from 'react';
import '#source/client/design-system/small-note.css';

export enum SmallNoteLook {
  LEVEL = 'level',
  UNION = 'union',
}

const lookClasses = {
  [SmallNoteLook.LEVEL]: 'link-note',
  [SmallNoteLook.UNION]: 'partnership-note',
} satisfies Record<SmallNoteLook, string>;

export function SmallNote(props: SmallNoteProps): ReactNode {
  return <div className={lookClasses[props.look]}>{props.children}</div>;
}

type SmallNoteProps = { children: ReactNode; look: SmallNoteLook };
