import type { ReactNode } from 'react';
import { CrossedText, SerifCrossedText } from '#source/client/design-system/crossed-text';
import { cardCopy } from '#source/client/texts/card-texts';

export function CrossText({ text }: CrossTextProps): ReactNode {
  return <CrossedText parts={text.split(cardCopy.cross)} />;
}

export function SerifCrossText({ text }: CrossTextProps): ReactNode {
  return <SerifCrossedText cross={cardCopy.cross} parts={text.split(cardCopy.cross)} />;
}

type CrossTextProps = { text: string };
