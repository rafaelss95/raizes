import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { WindowHeadParts } from '#source/client/design-system/window-head';
import type { WindowFocus, WindowLook } from '#source/client/design-system/window-shell';
import { WindowBody } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import { WindowHead } from '#source/client/design-system/window-head';
import { WindowShell } from '#source/client/design-system/window-shell';

export enum WindowHeight {
  CONTENT = 'content',
  STEADY = 'steady',
}

export enum WindowLayer {
  ABOVE = 'above',
  TOP = 'top',
  USUAL = 'usual',
}

export enum WindowTop {
  CHOICES = 'choices',
  TABS = 'tabs',
  TOOLS = 'tools',
}

export enum WindowWidth {
  LARGE = 'large',
  SMALL = 'small',
  USUAL = 'usual',
  WIDE = 'wide',
}

const topClasses = {
  [WindowTop.CHOICES]: 'window-choices',
  [WindowTop.TABS]: 'sheet-tabs',
  [WindowTop.TOOLS]: 'people-tools',
} satisfies Record<WindowTop, string>;

export function Window(props: WindowProps): ReactNode {
  const { foot, height = WindowHeight.CONTENT, layer = WindowLayer.USUAL, listKey = '' } = props;
  const { top, topLook = WindowTop.TABS } = props;
  const frame = useWindowFrame();
  const popup = useRef<HTMLDivElement>(null);
  return (
    <WindowShell
      focus={props.focus}
      height={height}
      initialFocus={popup}
      layer={layer}
      look={props.look}
      popup={popup}
      width={props.width ?? WindowWidth.USUAL}
    >
      <WindowHead frame={frame} head={props} />
      {top == null ? null : <div className={topClasses[topLook]}>{top}</div>}
      <WindowBody isLive={props.isLive} value={`${frame.value} ${listKey}`}>
        {props.children}
      </WindowBody>
      {foot == null ? null : <div className="sheet-foot">{foot}</div>}
    </WindowShell>
  );
}

type WindowParts = {
  children: ReactNode;
  focus?: WindowFocus | undefined;
  foot?: ReactNode;
  height?: WindowHeight | undefined;
  isLive?: boolean | undefined;
  layer?: WindowLayer | undefined;
  listKey?: string | undefined;
  look?: WindowLook | undefined;
  top?: ReactNode;
  topLook?: WindowTop | undefined;
  width?: WindowWidth | undefined;
};

export type WindowProps = WindowHeadParts & WindowParts;
