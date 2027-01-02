import type { ReactNode } from 'react';
import type { PageSlot } from '#source/client/app/page-slots';
import { pageSlots } from '#source/client/app/page-slots';
import { useStore } from '#source/client/app/use-store';

export function SlotContent({ children = null, name }: SlotContentProps): ReactNode {
  return useStore(pageSlots)[name] ?? children;
}

type SlotContentProps = { children?: ReactNode; name: PageSlot };
