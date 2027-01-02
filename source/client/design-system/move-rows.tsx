import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { DownIcon, UpIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/move-rows.css';

export enum MoveDirection {
  DOWN = 'down',
  UP = 'up',
}

const arrows = { [MoveDirection.DOWN]: DownIcon, [MoveDirection.UP]: UpIcon } satisfies Record<
  MoveDirection,
  IconComponent
>;

function MoveArrow({ direction }: MoveArrowProps): ReactNode {
  const Arrow = arrows[direction];
  return (
    <span aria-hidden="true" className="move-arrow" data-move={direction}>
      <Arrow size={16} weight={2.2} />
    </span>
  );
}

function MoveRow(props: MoveRowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <button
        className="move-row suggestion-row"
        data-part="move-row"
        onClick={props.onPress}
        type="button"
      >
        <MoveArrow direction={props.direction} />
        <span>
          <b className="suggestion-title">{props.title}</b>
          {props.detail.length === 0 ? null : (
            <small className="suggestion-detail">{props.detail}</small>
          )}
          {props.steps.map((step) => (
            <small className="move-row-step" key={step}>
              {step}
            </small>
          ))}
          {props.reasons.map((reason) => (
            <small className="move-row-reason" key={reason}>
              {reason}
            </small>
          ))}
        </span>
      </button>
    </li>
  );
}

function MoveRowsRoot(props: MoveRowsProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

export const MoveRows = { Root: MoveRowsRoot, Row: MoveRow } as const;

type MoveArrowProps = { direction: MoveDirection };

type MoveRowProps = MoveArrowProps & RowPress & RowText;

type MoveRowsProps = { children: ReactNode };

type RowPress = { onPress: () => void };

type RowText = {
  detail: string;
  reasons: ReadonlyArray<string>;
  steps: ReadonlyArray<string>;
  title: string;
};
