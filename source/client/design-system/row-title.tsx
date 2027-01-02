import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function RowTitle({ detail, title }: RowTitleProps): ReactNode {
  return (
    <>
      <Words className="suggestion-title" tag={WordsTag.NAME}>
        {title}
      </Words>
      {detail.length === 0 ? null : (
        <Words className="suggestion-detail" tag={WordsTag.NOTE}>
          {detail}
        </Words>
      )}
    </>
  );
}

type RowTitleProps = { detail: string; title: string };
