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
  TALL = 'tall',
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

export enum WindowValue {
  BODY = 'body',
  COVER = 'cover',
}

export enum WindowWidth {
  LARGE = 'large',
  SLIM = 'slim',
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
  const { cover, top, topLook = WindowTop.TABS, valueUse = WindowValue.BODY } = props;
  const frame = useWindowFrame();
  const popup = useRef<HTMLDivElement>(null);
  const isCovered = cover != null;
  const bodyValues = { [WindowValue.BODY]: frame.value, [WindowValue.COVER]: '' } satisfies Record<
    WindowValue,
    string
  >;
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
      <WindowHead frame={frame} head={props} isCovered={isCovered} />
      {top == null ? null : (
        <div className={topClasses[topLook]} inert={isCovered}>
          {top}
        </div>
      )}
      <WindowBody
        isCovered={isCovered}
        isLive={props.isLive}
        value={`${bodyValues[valueUse]} ${listKey}`}
      >
        {props.children}
      </WindowBody>
      <WindowFoot isCovered={isCovered}>{foot}</WindowFoot>
      {cover}
    </WindowShell>
  );
}

function WindowFoot({ children, isCovered }: WindowFootProps): ReactNode {
  return children == null ? null : (
    <div className="sheet-foot" inert={isCovered}>
      {children}
    </div>
  );
}

type WindowFootProps = { children: ReactNode; isCovered: boolean };

type WindowParts = {
  children: ReactNode;
  cover?: ReactNode;
  focus?: WindowFocus | undefined;
  foot?: ReactNode;
  height?: WindowHeight | undefined;
  isLive?: boolean | undefined;
  layer?: WindowLayer | undefined;
  listKey?: string | undefined;
  look?: WindowLook | undefined;
  top?: ReactNode;
  topLook?: WindowTop | undefined;
  valueUse?: WindowValue | undefined;
  width?: WindowWidth | undefined;
};

export type WindowProps = WindowHeadParts & WindowParts;
