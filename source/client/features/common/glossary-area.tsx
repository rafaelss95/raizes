import type { ReactNode } from 'react';
import { createContext, use, useId, useLayoutEffect, useMemo } from 'react';
import { useStoreValue } from '#source/client/app/use-store';
import { GlossaryWords } from '#source/client/features/common/glossary-words';
import { MarkedTexts } from '#source/client/glossary/marked-texts';

const AreaContext = createContext<MarkedTexts | null>(null);

export function GlossaryArea({ children }: GlossaryAreaProps): ReactNode {
  const texts = useMemo(() => new MarkedTexts(), []);
  useLayoutEffect(() => texts.mark(), [texts]);
  return <AreaContext value={texts}>{children}</AreaContext>;
}

export function GlossaryText({ children: text }: GlossaryTextProps): ReactNode {
  const texts = use(AreaContext);
  return texts == null ? text : <AreaText text={text} texts={texts} />;
}

export function PlainArea({ children }: GlossaryAreaProps): ReactNode {
  return <AreaContext value={null}>{children}</AreaContext>;
}

function AreaText({ text, texts }: AreaTextProps): ReactNode {
  const id = useId();
  const pieces = useStoreValue(texts.pieces, (piecesById) => piecesById.get(id));
  useLayoutEffect(() => texts.add(id, text), [id, text, texts]);
  return pieces == null ? text : <GlossaryWords pieces={pieces} />;
}

type AreaTextProps = { text: string; texts: MarkedTexts };

type GlossaryAreaProps = { children: ReactNode };

type GlossaryTextProps = { children: string };
