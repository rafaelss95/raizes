import type { ReactNode, RefObject } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useLayoutEffect, useRef } from 'react';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

export function WindowBody(props: WindowBodyProps): ReactNode {
  const body = useRef<HTMLDivElement>(null);
  useStartOfList(body, props.value);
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

export function useStartOfList(list: RefObject<HTMLElement | null>, value: string): void {
  const shownValue = useRef(value);
  useLayoutEffect(() => {
    if (shownValue.current !== value) {
      list.current?.scrollTo(0, 0);
    }
    shownValue.current = value;
  }, [list, value]);
}

type WindowBodyProps = {
  children: ReactNode;
  isCovered?: boolean | undefined;
  isLive?: boolean | undefined;
  value: string;
};

type WindowPlaceProps = { children: ReactNode };
