import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function Fold(props: FoldProps): ReactNode {
  return (
    <details className="journal-fold" data-part="fold">
      <summary className="journal-fold-title">
        <span>
          <Words tag={WordsTag.NAME}>{props.title}</Words>
          {props.hint == null ? null : (
            <Words className="journal-hint" tag={WordsTag.NOTE}>
              {props.hint}
            </Words>
          )}
        </span>
      </summary>
      {props.children}
    </details>
  );
}

type FoldProps = { children: ReactNode; hint?: string | undefined; title: string };
