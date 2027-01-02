import type { ReactNode, RefObject } from 'react';
import { useMemo, useRef } from 'react';
import { WindowFrameProvider, useWindowFrame } from '#source/client/design-system/window-frame';
import { WindowHead } from '#source/client/design-system/window-head';
import { WindowShell } from '#source/client/design-system/window-shell';
import '#source/client/design-system/form-box-window.css';

const FORM_SIZE = 'form';

export function FormBoxWindow(props: FormBoxWindowProps): ReactNode {
  const { children, closeLabel, firstFieldId, onClose, title } = props;
  const pageFrame = useWindowFrame();
  const frame = useMemo(
    () => ({ ...pageFrame, onClose: onClose ?? pageFrame.onClose }),
    [onClose, pageFrame],
  );
  const firstField = useMemo(() => fieldReference(firstFieldId), [firstFieldId]);
  const popup = useRef<HTMLDivElement>(null);
  return (
    <WindowFrameProvider value={frame}>
      <WindowShell initialFocus={firstField} popup={popup} width={FORM_SIZE}>
        <WindowHead frame={frame} head={{ closeLabel, title }} />
        {children}
      </WindowShell>
    </WindowFrameProvider>
  );
}

function fieldReference(id: string): RefObject<HTMLElement | null> {
  return {
    get current(): HTMLElement | null {
      return document.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    },
  };
}

type FormBoxWindowProps = {
  children: ReactNode;
  closeLabel: string;
  firstFieldId: string;
  onClose?: (() => void) | undefined;
  title: string;
};
