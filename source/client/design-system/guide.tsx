import type { ReactNode } from 'react';
import '#source/client/design-system/guide.css';

export const Guide = { Notes, Root, Steps };

function Notes(props: GuideTextsProps): ReactNode {
  return (
    <ul className="guide-notes">
      {props.texts.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
}

function Root(props: GuideProps): ReactNode {
  return <div className="guide">{props.children}</div>;
}

function Steps(props: GuideTextsProps): ReactNode {
  return (
    <ol className="guide-steps">
      {props.texts.map((text) => (
        <li className="guide-step" key={text}>
          {text}
        </li>
      ))}
    </ol>
  );
}

type GuideProps = { children: ReactNode };

type GuideTextsProps = { texts: ReadonlyArray<string> };
