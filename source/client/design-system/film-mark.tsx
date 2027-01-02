import type { ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import { div as Moving, path as MovingPath, svg as MovingDrawing } from 'motion/react-m';
import type { MarkStroke } from '#source/client/design-system/mark-strokes';
import { markStrokes } from '#source/client/design-system/mark-strokes';

const PEN_DOWN_SHARE = 0.01;
const entering = { duration: 0.5, ease: 'easeOut' } as const;
const gone = { opacity: 0, scale: 1.05, transition: { duration: 0.5, ease: 'easeIn' } } as const;
const faint = { opacity: 0, scale: 0.96 } as const;
const seen = { opacity: 1, scale: 1 } as const;

export function FilmMark({ isShown, name }: FilmMarkProps): ReactNode {
  return (
    <AnimatePresence>
      {isShown ? (
        <Moving className="film-mark" data-part="film-mark" exit={gone} key="mark">
          <MovingDrawing
            animate={seen}
            className="film-mark-drawing"
            initial={faint}
            transition={entering}
            viewBox="-72 10 944 1190"
          >
            <title>{name}</title>
            <defs>
              {markStrokes.map((stroke, index) => (
                <PenStroke index={index} key={stroke.line} stroke={stroke} />
              ))}
            </defs>
            <use href="#brand-tree" />
            <g className="film-mark-letters">
              {markStrokes.map(({ shape }, index) => (
                <path d={shape} key={shape} mask={`url(#${strokeId(index)})`} />
              ))}
            </g>
          </MovingDrawing>
        </Moving>
      ) : null}
    </AnimatePresence>
  );
}

function PenStroke({ index, stroke }: PenStrokeProps): ReactNode {
  const { delay, duration, length, line, width } = stroke;
  return (
    <mask height="500" id={strokeId(index)} maskUnits="userSpaceOnUse" width="944" x="-72" y="700">
      <MovingPath
        animate={{ opacity: [0, 1, 1], strokeDashoffset: [length, 0] }}
        className="pen-stroke"
        d={line}
        initial={{ opacity: 0, strokeDashoffset: length }}
        strokeDasharray={`${String(length)} ${String(length)}`}
        strokeWidth={width}
        transition={{
          delay,
          duration,
          ease: 'linear',
          opacity: { delay, duration, ease: 'linear', times: [0, PEN_DOWN_SHARE, 1] },
        }}
      />
    </mask>
  );
}

function strokeId(index: number): string {
  return `root-stroke-${String(index)}`;
}

type FilmMarkProps = { isShown: boolean; name: string };

type PenStrokeProps = { index: number; stroke: MarkStroke };
