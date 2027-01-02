import type { ReactNode } from 'react';
import {
  SPRIG_BRANCH_PATH,
  SPRIG_LEAF_PATH,
  sprigLeaves,
} from '#source/client/design-system/sprig-shapes';

export enum EmptyPicture {
  BELL = 'bell',
  CALENDAR = 'calendar',
  CHECK = 'check',
  LEAF = 'leaf',
  LENS = 'lens',
  LETTER = 'letter',
  QUESTION = 'question',
}

const picturePaths = {
  [EmptyPicture.BELL]:
    'M-6-2a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H-8S-6 3-6-2zM-2 8a2.200 2.200 0 0 0 4 0',
  [EmptyPicture.CALENDAR]:
    'M-6.500-7h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2zM-8.500-2h17M-4-9.500v4M4-9.500v4',
  [EmptyPicture.CHECK]: 'M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M-4 .500l3 3 5.500-6',
  [EmptyPicture.LEAF]: 'M-7 8C-8-3-1-9 9-9 9 2 3 8-5 6M-8 10C-5 4-1 0 4-4',
  [EmptyPicture.LENS]:
    'M-8-1.500a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M3.500 3.500l5.500 5.500',
  [EmptyPicture.LETTER]:
    'M-7-6.500h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-14a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM-8.500-5L0 2l8.500-7',
  [EmptyPicture.QUESTION]:
    'M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M-2.700-2.500a2.700 2.700 0 1 1 4 2.400C.300.500 0 1 0 2M0 4.700v.1',
} satisfies Record<EmptyPicture, string>;

export function EmptyState(props: EmptyStateProps): ReactNode {
  return (
    <div className="empty-list" data-part="empty">
      <svg aria-hidden="true" className="sprig" viewBox="-86 -26 172 68">
        <HalfSprig />
        <g transform="scale(-1 1)">
          <HalfSprig />
        </g>
        <g className="sprig-drawing" transform="translate(0 -3) scale(1.7)">
          <path d={picturePaths[props.picture]} />
        </g>
      </svg>
      <b className="empty-title">{props.title}</b>
      <p className="empty-hint">{props.hint}</p>
      {props.children}
    </div>
  );
}

function HalfSprig(): ReactNode {
  return (
    <>
      <path className="sprig-branch" d={SPRIG_BRANCH_PATH} />
      {sprigLeaves.map((place) => (
        <path d={SPRIG_LEAF_PATH} key={place} transform={place} />
      ))}
    </>
  );
}

type EmptyStateProps = { children?: ReactNode; hint: string; picture: EmptyPicture; title: string };
