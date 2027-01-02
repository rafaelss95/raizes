import type { ReactNode } from 'react';

export enum LineDash {
  LONG = 'very-probable',
  NONE = 'none',
  SHORT = 'probable',
}

export function LevelLine(props: LevelLineProps): ReactNode {
  return (
    <span
      aria-hidden="true"
      className="level-line"
      data-level={props.dash}
      data-part="level-line"
    />
  );
}

export function LevelName(props: LevelNameProps): ReactNode {
  return <b className="link-level-name">{props.children}</b>;
}

export function ToldLevel(props: ToldLevelProps): ReactNode {
  return (
    <div className="level-told">
      <LevelLine dash={props.dash} />
      <LevelName>{props.name}</LevelName>
      {props.children}
    </div>
  );
}

type LevelLineProps = { dash: LineDash };

type LevelNameProps = { children: ReactNode };

type ToldLevelProps = { children: ReactNode; dash: LineDash; name: ReactNode };
