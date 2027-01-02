import type { ReactNode } from 'react';
import { CrossedText, SerifCrossedText } from '#source/client/design-system/cross-text';
import { cardCopy } from '#source/client/texts/card-texts';

export function CrossText({ text }: CrossTextProps): ReactNode {
  return <CrossedText cross={cardCopy.cross} text={text} />;
}

export function SerifCrossText({ text }: CrossTextProps): ReactNode {
  return <SerifCrossedText cross={cardCopy.cross} text={text} />;
}

type CrossTextProps = { text: string };
