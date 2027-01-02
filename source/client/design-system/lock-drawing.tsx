import type { ReactNode } from 'react';
import { LineDrawing } from '#source/client/design-system/line-drawing';
import { LOCK_PATH } from '#source/client/design-system/lock-path';

export enum LockLook {
  CARD = 'card',
  SHEET = 'sheet',
  TEXT = 'text',
}

const lookClasses = {
  [LockLook.CARD]: 'option-lock',
  [LockLook.SHEET]: 'sheet-lock',
  [LockLook.TEXT]: 'lock-drawing',
} satisfies Record<LockLook, string>;

export function LockDrawing({ label, look = LockLook.TEXT }: LockDrawingProps): ReactNode {
  return <LineDrawing className={lookClasses[look]} label={label} path={LOCK_PATH} />;
}

export function LockedSeal(): ReactNode {
  return (
    <span className="locked-seal">
      <LockDrawing />
    </span>
  );
}

type LockDrawingProps = { label?: string | undefined; look?: LockLook | undefined };
