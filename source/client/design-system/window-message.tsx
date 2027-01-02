import type { ReactNode } from 'react';

export function WindowMessage(props: WindowMessageProps): ReactNode {
  return (
    <div className="sheet-message">
      <p>{props.text}</p>
      {props.children}
    </div>
  );
}

type WindowMessageProps = { children?: ReactNode; text: string };
