import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';
import type { Draw } from '#source/client/design-system/drawing';
import { Pressable } from '#source/client/design-system/button';
import '#source/client/design-system/print-desk.css';
import { Drawing } from '#source/client/design-system/drawing';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum DeskShape {
  TALL = 'tall',
  WIDE = 'wide',
}

const HALF = 0.5;

function Choice(props: ChoiceProps): ReactNode {
  return (
    <Pressable className="print-model" isPressed={props.isChosen} onPress={props.onChoose}>
      <span className="print-thumbnail">
        <Drawing className="print-miniature" draw={props.draw} />
      </span>
      <Words className="print-model-name" tag={WordsTag.NAME}>
        {props.name}
      </Words>
      <Words className="print-count" tag={WordsTag.NOTE}>
        {props.count}
      </Words>
    </Pressable>
  );
}

function Choices(props: WordsProps): ReactNode {
  return <fieldset className="print-models">{props.children}</fieldset>;
}

function Explanation(props: WordsProps): ReactNode {
  return (
    <Words className="print-explanation" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

function Note(props: WordsProps): ReactNode {
  return (
    <Words className="print-note" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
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
      <Pressable className="button print-zoom" onPress={props.onZoom}>
        {props.zoomText}
      </Pressable>
    </div>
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
