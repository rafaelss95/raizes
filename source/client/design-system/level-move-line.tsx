import type { ReactNode } from 'react';
import type { MoveDirection } from '#source/client/design-system/move-rows';
import { LevelName } from '#source/client/design-system/level-line';
import '#source/client/design-system/level-move-line.css';
import { MoveArrow } from '#source/client/design-system/move-rows';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function LevelMoveLine(props: LevelMoveLineProps): ReactNode {
  return (
    <div className="level-moved">
      <MoveArrow direction={props.direction} />
      <span>
        <LevelName>{props.title}</LevelName>
        <Words className="level-step" tag={WordsTag.NOTE}>
          {props.detail}
        </Words>
      </span>
    </div>
  );
}

type LevelMoveLineProps = { detail: ReactNode; direction: MoveDirection; title: ReactNode };
