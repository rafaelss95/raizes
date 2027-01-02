import type { ReactNode } from 'react';

export function LinkReason(props: LinkReasonProps): ReactNode {
  return (
    <div className="link-reason">
      {props.label == null ? null : (
        <>
          <b className="link-reason-title">{props.label}:</b>{' '}
        </>
      )}
      {props.children}
    </div>
  );
}

type LinkReasonProps = { children: ReactNode; label?: string | undefined };
