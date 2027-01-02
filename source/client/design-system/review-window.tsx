import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { WindowHeadParts } from '#source/client/design-system/window-head';
import { StatusTone } from '#source/client/design-system/form';
import { WindowHeight, WindowLayer, WindowWidth } from '#source/client/design-system/window';
import { WindowBody } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import { WindowHead } from '#source/client/design-system/window-head';
import { WindowShell } from '#source/client/design-system/window-shell';
import '#source/client/design-system/review.css';

const REVIEW_SIZE = 'review';
const statusClasses = {
  [StatusTone.ERROR]: 'error hint review-status',
  [StatusTone.QUIET]: 'hint review-status',
} satisfies Record<StatusTone, string>;

export function ReviewWindow(props: ReviewWindowProps): ReactNode {
  const { foot, picture, status } = props;
  const frame = useWindowFrame();
  const popup = useRef<HTMLDivElement>(null);
  return (
    <WindowShell
      height={picture == null ? WindowHeight.STEADY : REVIEW_SIZE}
      initialFocus={popup}
      layer={WindowLayer.USUAL}
      popup={popup}
      width={picture == null ? WindowWidth.USUAL : REVIEW_SIZE}
    >
      <WindowHead frame={frame} head={props} />
      <div className="review-columns">
        {picture}
        <div className="review-side">
          <WindowBody value={props.listKey}>{props.children}</WindowBody>
          <p aria-live="polite" className={statusClasses[status.tone]} data-part="status">
            {status.text}
          </p>
          {foot == null ? null : <div className="sheet-foot">{foot}</div>}
        </div>
      </div>
    </WindowShell>
  );
}

type ReviewParts = {
  children: ReactNode;
  foot: ReactNode;
  listKey: string;
  picture: ReactNode;
  status: ReviewStatus;
};

type ReviewStatus = { text: string; tone: StatusTone };

type ReviewWindowProps = ReviewParts & WindowHeadParts;
