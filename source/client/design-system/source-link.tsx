import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { LockDrawing } from '#source/client/design-system/lock-drawing';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';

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
      <OutsideLink address={props.address} look={OutsideLinkLook.SOURCE}>
        {props.children}
      </OutsideLink>
    </div>
  );
}

type SourceButtonProps = { children: ReactNode; isLocked: boolean; onPress: () => void };

type SourceLinkProps = { address: string; children: ReactNode };
