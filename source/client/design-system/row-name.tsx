import type { ReactNode } from 'react';

export function RowName({ detail, title }: RowNameProps): ReactNode {
  return (
    <>
      <b className="suggestion-title">{title}</b>
      {detail.length === 0 ? null : <small className="suggestion-detail">{detail}</small>}
    </>
  );
}

type RowNameProps = { detail: string; title: string };
