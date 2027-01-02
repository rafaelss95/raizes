import type { ReactNode, RefObject } from 'react';
import { AnimatedText } from '#source/client/design-system/animated-text';
import '#source/client/design-system/journey.css';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

export enum JourneyStage {
  ARRIVED = 'arrived',
  TRAVELING = 'traveling',
}

export function JourneyCanvas({ reference }: JourneyCanvasProps): ReactNode {
  return (
    <canvas
      aria-hidden="true"
      className="journey-canvas"
      data-part="journey-canvas"
      ref={reference}
    />
  );
}

export function JourneyPeople({ children }: JourneyPeopleProps): ReactNode {
  return <div className="journey-people">{children}</div>;
}

export function JourneyPerson({ children, name, onPress }: JourneyPersonProps): ReactNode {
  return (
    <Pressable className="journey-person" onPress={onPress}>
      {children}
      <span>{name}</span>
    </Pressable>
  );
}

export function JourneyPlace(props: JourneyPlaceProps): ReactNode {
  const { count, isChosen, name, onPress } = props;
  return (
    <Pressable className="journey-place" isPressed={isChosen} onPress={onPress}>
      {name}
      <Words className="journey-place-count" tag={WordsTag.NOTE}>
        {count}
      </Words>
    </Pressable>
  );
}

export function JourneyTell({ children, onPress }: JourneyTellProps): ReactNode {
  return (
    <button className="journey-place tell-place" data-family-only onClick={onPress} type="button">
      {children}
    </button>
  );
}

export function JourneyText(props: JourneyTextProps): ReactNode {
  const { children, places, reference, stage, title } = props;
  return (
    <div className="journey-text" ref={reference}>
      <h2 aria-live="polite" className="journey-title" data-part="journey-title">
        <AnimatedText text={title} />
      </h2>
      <div aria-live="polite" className="journey-sentence" data-part="journey-sentence">
        {children}
      </div>
      <div className="journey-places" data-part="journey-places" data-stage={stage}>
        {places}
      </div>
    </div>
  );
}

type JourneyCanvasProps = { reference: RefObject<HTMLCanvasElement | null> };

type JourneyPeopleProps = { children: ReactNode };

type JourneyPersonProps = { children: ReactNode; name: string; onPress: () => void };

type JourneyPlaceProps = { count: number; isChosen: boolean; name: string; onPress: () => void };

type JourneyTellProps = { children: ReactNode; onPress: () => void };

type JourneyTextProps = {
  children: ReactNode;
  places: ReactNode;
  reference: RefObject<HTMLDivElement | null>;
  stage: JourneyStage;
  title: string;
};
