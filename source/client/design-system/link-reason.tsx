import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function LinkReason(props: LinkReasonProps): ReactNode {
  return (
    <div className="link-reason">
      {props.label == null ? null : (
        <>
          <Words className="link-reason-title" tag={WordsTag.NAME}>
            {props.label}:
          </Words>{' '}
        </>
      )}
      {props.children}
    </div>
  );
}

type LinkReasonProps = { children: ReactNode; label?: string | undefined };
