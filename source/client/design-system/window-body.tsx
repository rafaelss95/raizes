import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useLayoutEffect, useRef } from 'react';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

export function WindowBody(props: WindowBodyProps): ReactNode {
  const { value } = props;
  const body = useRef<HTMLDivElement>(null);
  const shownValue = useRef(value);
  useLayoutEffect(() => {
    if (shownValue.current !== value && body.current != null) {
      body.current.scrollTop = 0;
    }
    shownValue.current = value;
  }, [value]);
  return (
    <WindowBodyContext value={body}>
      <div
        aria-live={props.isLive === true ? 'polite' : undefined}
        className="window-body"
        data-part="window-body"
        inert={props.isCovered}
        ref={body}
      >
        {props.children}
      </div>
    </WindowBodyContext>
  );
}

export function WindowPlace(props: WindowPlaceProps): ReactNode {
  const place = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={place} />
      <Dialog.Portal container={place} keepMounted>
        {props.children}
      </Dialog.Portal>
    </>
  );
}

type WindowBodyProps = {
  children: ReactNode;
  isCovered: boolean;
  isLive?: boolean | undefined;
  value: string;
};

type WindowPlaceProps = { children: ReactNode };
