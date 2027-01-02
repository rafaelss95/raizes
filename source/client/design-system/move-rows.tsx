import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { DownIcon, UpIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/move-rows.css';
import { RowList, RowLook } from '#source/client/design-system/row-list';
import { RowTitle } from '#source/client/design-system/row-title';

export enum MoveDirection {
  DOWN = 'down',
  UP = 'up',
}

const arrows = { [MoveDirection.DOWN]: DownIcon, [MoveDirection.UP]: UpIcon } satisfies Record<
  MoveDirection,
  IconComponent
>;

export function MoveArrow({ direction }: MoveArrowProps): ReactNode {
  const Arrow = arrows[direction];
  return (
    <span aria-hidden="true" className="move-arrow" data-move={direction}>
      <Arrow size={16} weight={2.2} />
    </span>
  );
}

function MoveRow(props: MoveRowProps): ReactNode {
  return (
    <RowList.Row
      look={RowLook.MOVE}
      mark={<MoveArrow direction={props.direction} />}
      onPress={props.onPress}
      part="move-row"
    >
      <RowTitle detail={props.detail} title={props.title} />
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
    </RowList.Row>
  );
}

export const MoveRows = { Root: RowList.Root, Row: MoveRow } as const;

type MoveArrowProps = { direction: MoveDirection };

type MoveRowProps = MoveArrowProps & RowPress & RowText;

type RowPress = { onPress: () => void };

type RowText = {
  detail: string;
  reasons: ReadonlyArray<string>;
  steps: ReadonlyArray<string>;
  title: string;
};
