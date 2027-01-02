import type { RefObject } from 'react';
import { createContext, use, useEffect } from 'react';
import { noop } from '#source/client/design-system/noop';

const WindowFrameContext = createContext<WindowFrame>({
  guard: noop,
  isInstant: false,
  name: '',
  onClose: noop,
  order: 0,
  value: '',
});
export const WindowFrameProvider = WindowFrameContext.Provider;
export const WindowBodyContext = createContext<RefObject<HTMLDivElement | null>>({ current: null });

export function useCloseGuard(canClose: () => boolean): void {
  const { guard } = use(WindowFrameContext);
  useEffect(() => {
    guard(canClose);
    return (): void => guard(null);
  }, [canClose, guard]);
}

export function useWindowFrame(): WindowFrame {
  return use(WindowFrameContext);
}

export type CloseGuard = (() => boolean) | null;

export type WindowFrame = {
  guard: (canClose: CloseGuard) => void;
  isInstant: boolean;
  name: string;
  onClose: () => void;
  order: number;
  value: string;
};
