import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export function SourceButton(props: SourceButtonProps): ReactNode {
  return (
    <div>
      <Pressable className="source-link" onPress={props.onPress} part="source-link">
        {props.isLocked ? (
          <>
            <LockDrawing />{' '}
          </>
        ) : null}
        {props.children}
      </Pressable>
    </div>
  );
}

export function SourceLink(props: SourceLinkProps): ReactNode {
  return (
    <div>
      <a className="source-link" href={props.address} rel="noopener" target="_blank">
        {props.children}
      </a>
    </div>
  );
}

function LockDrawing(): ReactNode {
  return (
    <svg aria-hidden="true" className="lock-drawing" viewBox="0 0 24 24">
      <path d="M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3" />
      <rect height="9.500" rx="2.200" width="13" x="5.500" y="10.500" />
      <path d="M12 14.300v2" />
    </svg>
  );
}

type SourceButtonProps = { children: ReactNode; isLocked: boolean; onPress: () => void };

type SourceLinkProps = { address: string; children: ReactNode };
