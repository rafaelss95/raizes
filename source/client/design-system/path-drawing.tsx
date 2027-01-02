import type { ReactNode } from 'react';
import { button as MovingButton, path as MovingPath } from 'motion/react-m';
import type { PathFigureMotion, PathLineMotion } from '#source/client/design-system/path-motion';
import '#source/client/design-system/path-drawing.css';
import { figureMotion, lineMotion } from '#source/client/design-system/path-motion';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const PIXELS_IN_REM = 16;

export enum PathLineLook {
  DASHED = 'dashed',
  REVERSED = 'reversed',
  SOLID = 'solid',
}

export function PathDrawing(props: PathDrawingProps): ReactNode {
  const { height, width } = props;
  const place = useStyleProperties<HTMLDivElement>({ height: inRem(height) });
  return (
    <div className="path-drawing" data-part="path-drawing" ref={place}>
      <svg
        aria-hidden="true"
        className="path-drawing-lines"
        height={inRem(height)}
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        width={inRem(width)}
      >
        {props.lines.map((line) => (
          <PathLine key={`${String(line.step)} ${line.shape}`} line={line} />
        ))}
      </svg>
      {props.figures.map((figure) => (
        <PathPerson figure={figure} key={figure.key} />
      ))}
    </div>
  );
}

function inRem(pixels: number): string {
  return `${String(pixels / PIXELS_IN_REM)}rem`;
}

function PathLine({ line: { look, shape, step } }: PathLineProps): ReactNode {
  const isStill = useMotionReduced();
  const isDashed = look === PathLineLook.DASHED;
  const movement: PathLineMotion = lineMotion({
    isDashed,
    isReversed: look === PathLineLook.REVERSED,
    step,
  });
  return isStill ? (
    <path
      className="path-drawing-line"
      d={shape}
      data-dashed={isDashed ? true : undefined}
      data-part="path-line"
    />
  ) : (
    <MovingPath
      animate={movement.animate}
      className="path-drawing-line"
      d={shape}
      data-dashed={isDashed ? true : undefined}
      data-part="path-line"
      initial={movement.initial}
      transition={movement.transition}
    />
  );
}

function PathPerson({ figure }: PathPersonProps): ReactNode {
  const { isEnd, left, menuPersonId, name, note, onPress, picture, step, title, top, width } =
    figure;
  const isStill = useMotionReduced();
  const place = useStyleProperties<HTMLButtonElement>({
    left: inRem(left),
    top: inRem(top),
    width: inRem(width),
  });
  const movement: PathFigureMotion = figureMotion({ isEnd, step });
  return (
    <MovingButton
      animate={isStill ? false : movement.animate}
      className="figure path-drawing-person"
      data-end={isEnd ? true : undefined}
      data-menu-person={menuPersonId}
      data-part="path-person"
      initial={isStill ? false : movement.initial}
      onClick={onPress}
      ref={place}
      title={title}
      transition={movement.transition}
      type="button"
    >
      {picture}
      <Words className="figure-name" tag={WordsTag.NAME}>
        {name}
      </Words>
      {note == null ? null : (
        <Words className="path-drawing-note" tag={WordsTag.NOTE}>
          {note}
        </Words>
      )}
    </MovingButton>
  );
}

type FigurePlace = { left: number; step: number; top: number; width: number };

type FigureText = { name: string; note: string | null; picture: ReactNode; title: string };

type PathDrawingProps = {
  figures: ReadonlyArray<PathFigure>;
  height: number;
  lines: ReadonlyArray<PathStroke>;
  width: number;
};

type PathFigure = FigurePlace & FigureText & PathTarget;

type PathLineProps = { line: PathStroke };

type PathPersonProps = { figure: PathFigure };

type PathStroke = { look: PathLineLook; shape: string; step: number };

type PathTarget = { isEnd: boolean; key: string; menuPersonId: string; onPress: () => void };
