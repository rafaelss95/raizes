import type { MotionValue } from 'motion/react';
import type { RefObject } from 'react';
import { useMotionValue } from 'motion/react';
import { useState } from 'react';
import type { ScreenBox, NotePlace } from '#source/client/design-system/spotlight-placement';
import {
  approachedBox,
  isSameNotePlace,
  lightBox,
  notePlace,
} from '#source/client/design-system/spotlight-placement';
import { useMotionReduced } from '#source/client/design-system/use-screen';

export function useSpotlightPlacement({ area, index, note }: SpotlightParts): SpotlightPlacement {
  const light = useMotionValue<ScreenBox>(wholeScreen());
  const isStill = useMotionReduced();
  const [place, setPlace] = useState<NotePlace | null>(null);
  const [readyIndex, setReadyIndex] = useState<number | null>(null);
  const follow = (target: ScreenBox, elapsed: number): void => {
    if (area.current == null || note.current == null) {
      return;
    }
    const goal = lightBox(target, { height: innerHeight, width: innerWidth });
    const nextPlace = notePlace({
      area: area.current.getBoundingClientRect(),
      light: goal,
      note: { height: note.current.offsetHeight, width: note.current.offsetWidth },
    });
    light.set(isStill ? goal : approachedBox(light.get(), goal, elapsed));
    setPlace((current) => (isSameNotePlace(current, nextPlace) ? current : nextPlace));
    if (light.get() === goal) {
      setReadyIndex(index);
    }
  };
  return { follow, isReady: readyIndex === index, light, note: place };
}

function wholeScreen(): ScreenBox {
  return { bottom: innerHeight, left: 0, right: innerWidth, top: 0 };
}

type SpotlightParts = {
  area: RefObject<HTMLElement | null>;
  index: number;
  note: RefObject<HTMLElement | null>;
};

type SpotlightPlacement = {
  follow: (target: ScreenBox, elapsed: number) => void;
  isReady: boolean;
  light: MotionValue<ScreenBox>;
  note: NotePlace | null;
};
