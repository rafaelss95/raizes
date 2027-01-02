import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useRef } from 'react';
import type { WindowFrame } from '#source/client/design-system/window-frame';
import { IconButton } from '#source/client/design-system/button';
import { BackIcon, CloseIcon } from '#source/client/design-system/icon';
import { WindowBody } from '#source/client/design-system/window-body';
import { useWindowFrame } from '#source/client/design-system/window-frame';
import { WindowShell } from '#source/client/design-system/window-shell';

export enum WindowHeight {
  CONTENT = 'content',
  STEADY = 'steady',
}

export enum WindowLayer {
  ABOVE = 'above',
  USUAL = 'usual',
}

export enum WindowTop {
  TABS = 'tabs',
  TOOLS = 'tools',
}

export enum WindowWidth {
  USUAL = 'usual',
  WIDE = 'wide',
}

const topClasses = {
  [WindowTop.TABS]: 'sheet-tabs',
  [WindowTop.TOOLS]: 'people-tools',
} satisfies Record<WindowTop, string>;

export function Window(props: WindowProps): ReactNode {
  const frame = useWindowFrame();
  const popup = useRef<HTMLDivElement>(null);
  return (
    <WindowShell
      height={props.height ?? WindowHeight.CONTENT}
      initialFocus={popup}
      layer={props.layer}
      popup={popup}
      width={props.width ?? WindowWidth.USUAL}
    >
      <WindowHead frame={frame} window={props} />
      <WindowTopBand window={props} />
      <WindowBody isLive={props.isLive} value={bodyKey(frame, props)}>
        {props.children}
      </WindowBody>
      {props.foot == null ? null : <div className="sheet-foot">{props.foot}</div>}
    </WindowShell>
  );
}

function bodyKey({ value }: WindowFrame, { listKey = '' }: WindowProps): string {
  return `${value} ${listKey}`;
}

function WindowTopBand({ window }: TopBandProps): ReactNode {
  return window.top == null ? null : (
    <div className={topClasses[window.topLook ?? WindowTop.TABS]}>{window.top}</div>
  );
}

function WindowHead({ frame, window }: FramedWindowProps): ReactNode {
  return (
    <div className="window-head">
      {window.back == null ? null : (
        <button
          aria-label={window.back.label}
          className="suggestions-back"
          data-part="back"
          onClick={() => window.back?.onPress()}
          type="button"
        >
          <BackIcon />
        </button>
      )}
      <Dialog.Title className="window-title">{window.title}</Dialog.Title>
      {window.aside}
      <IconButton
        icon={CloseIcon}
        label={window.closeLabel}
        onPress={() => frame.onClose()}
        part="close"
      />
    </div>
  );
}

type FramedWindowProps = { frame: WindowFrame; window: WindowProps };

type TopBandProps = { window: WindowProps };

type WindowBack = { label: string; onPress: () => void };

export type WindowProps = {
  aside?: ReactNode;
  back?: WindowBack | undefined;
  children: ReactNode;
  closeLabel: string;
  foot?: ReactNode;
  height?: WindowHeight | undefined;
  isLive?: boolean | undefined;
  layer?: WindowLayer | undefined;
  listKey?: string | undefined;
  title: string;
  top?: ReactNode;
  topLook?: WindowTop | undefined;
  width?: WindowWidth | undefined;
};
