import type { ReactNode } from 'react';
import { CrossIcon } from '#source/client/design-system/icon';
import { cardCopy } from '#source/client/texts/card-texts';

export function CrossText({ children }: CrossTextProps): ReactNode {
  const [before, ...after] = children.split(cardCopy.cross);
  return after.length === 0 ? (
    children
  ) : (
    <>
      {before}
      <CrossIcon />
      {after.join(cardCopy.cross)}
    </>
  );
}

type CrossTextProps = { children: string };
