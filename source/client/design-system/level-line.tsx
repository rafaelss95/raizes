import type { ReactNode } from 'react';

export enum LineDash {
  LONG = 'very-probable',
  NONE = 'none',
  SHORT = 'probable',
}

export function LevelLine(props: LevelLineProps): ReactNode {
  return <span aria-hidden="true" className="level-line" data-level={props.dash} />;
}

export function ToldLevel(props: ToldLevelProps): ReactNode {
  return (
    <div className="level-told">
      <LevelLine dash={props.dash} />
      <b className="link-level-name">{props.name}</b>
      {props.children}
    </div>
  );
}

type LevelLineProps = { dash: LineDash };

type ToldLevelProps = { children: ReactNode; dash: LineDash; name: string };
