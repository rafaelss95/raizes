import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';
import '#source/client/design-system/print-desk.css';

export enum DeskShape {
  TALL = 'tall',
  WIDE = 'wide',
}

const HALF = 0.5;

function Choice(props: ChoiceProps): ReactNode {
  return (
    <button
      aria-pressed={props.isChosen}
      className="print-model"
      onClick={props.onChoose}
      type="button"
    >
      <span className="print-thumbnail">
        <Drawing className="print-miniature" draw={props.draw} label={null} />
      </span>
      <b className="print-model-name">{props.name}</b>
      <small className="print-count">{props.count}</small>
    </button>
  );
}

function Choices(props: WordsProps): ReactNode {
  return <fieldset className="print-models">{props.children}</fieldset>;
}

function Explanation(props: WordsProps): ReactNode {
  return <p className="print-explanation">{props.children}</p>;
}

function Note(props: WordsProps): ReactNode {
  return <p className="print-note">{props.children}</p>;
}

function Root(props: WordsProps): ReactNode {
  return <div className="print-body">{props.children}</div>;
}

function Stage(props: StageProps): ReactNode {
  const { closePlace, isClose } = props;
  const desk = useRef<HTMLDivElement>(null);
  const { across, down } = closePlace;
  useLayoutEffect(() => {
    const element = desk.current;
    element?.scrollTo(
      element.scrollWidth * across - element.clientWidth * HALF,
      isClose ? element.scrollHeight * down - element.clientHeight * HALF : 0,
    );
  }, [across, down, isClose]);
  return (
    <div className="print-stage">
      <div className="print-desk" data-shape={props.shape} data-zoom={isClose} ref={desk}>
        <Drawing className="print-preview" draw={props.draw} label={props.label} />
      </div>
      <button className="button print-zoom" onClick={props.onZoom} type="button">
        {props.zoomText}
      </button>
    </div>
  );
}

function Drawing({ className, draw, label }: DrawingProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (canvas.current != null) {
      draw?.(canvas.current);
    }
  }, [draw]);
  return (
    <canvas
      aria-hidden={label == null}
      aria-label={label ?? undefined}
      className={className}
      height={0}
      ref={canvas}
      role={label == null ? undefined : 'img'}
      width={0}
    />
  );
}

export const PrintDesk = { Choice, Choices, Explanation, Note, Root, Stage };

type ChoiceProps = {
  count: string;
  draw: Draw | null;
  isChosen: boolean;
  name: string;
  onChoose: () => void;
};

export type Draw = (canvas: HTMLCanvasElement) => void;

type DrawingProps = { className: string; draw: Draw | null; label: string | null };

type Place = { across: number; down: number };

type StageProps = {
  closePlace: Place;
  draw: Draw | null;
  isClose: boolean;
  label: string;
  onZoom: () => void;
  shape: DeskShape;
  zoomText: string;
};

type WordsProps = { children: ReactNode };
