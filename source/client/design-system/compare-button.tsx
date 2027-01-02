import type { ReactNode } from 'react';
import { iconPaths } from '#source/client/design-system/icon-paths';
import { LineDrawing } from '#source/client/design-system/line-drawing';
import { screenIconPaths } from '#source/client/design-system/screen-icon-paths';

export enum CompareShape {
  BACK = 'back',
  CHANGE = 'change',
  CLOSE = 'close',
  CLOSER = 'closer',
  FARTHER = 'farther',
  FORWARD = 'forward',
}

const shapePaths = {
  [CompareShape.BACK]: iconPaths.back,
  [CompareShape.CHANGE]: 'M8 9.500l4-4 4 4M8 14.500l4 4 4-4',
  [CompareShape.CLOSE]: iconPaths.close,
  [CompareShape.CLOSER]: screenIconPaths.plus,
  [CompareShape.FARTHER]: 'M5 12h14',
  [CompareShape.FORWARD]: iconPaths.forward,
} satisfies Record<CompareShape, string>;

export function CompareButton(props: CompareButtonProps): ReactNode {
  return (
    <button
      aria-label={props.label}
      className="compare-round"
      data-part={props.part}
      disabled={props.isDisabled}
      onClick={props.onPress}
      type="button"
    >
      <CompareIcon shape={props.shape} />
    </button>
  );
}

export function CompareIcon({ shape }: CompareIconProps): ReactNode {
  return <LineDrawing className="compare-icon" path={shapePaths[shape]} />;
}

type CompareButtonProps = {
  isDisabled?: boolean | undefined;
  label: string;
  onPress: () => void;
  part: string;
  shape: CompareShape;
};

type CompareIconProps = { shape: CompareShape };
