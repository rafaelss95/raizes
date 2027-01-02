import type { ReactNode } from 'react';

export function RecordHead(props: RecordHeadProps): ReactNode {
  return (
    <>
      <h3 className="question-title">{props.title}</h3>
      <p className="hint">{props.text}</p>
      <p className="journal-status">
        {props.status} {props.chip}
      </p>
    </>
  );
}

type RecordHeadProps = { chip: ReactNode; status: string; text: string; title: string };
