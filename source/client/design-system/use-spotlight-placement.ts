import type { RefObject } from 'react';
import { useRef, useState } from 'react';
import type { ScreenBox, NotePlace } from '#source/client/design-system/spotlight-placement';
import {
  isSameBox,
  isSameNotePlace,
  lightBox,
  notePlace,
} from '#source/client/design-system/spotlight-placement';

export function useSpotlightPlacement({ area, index, note }: SpotlightParts): SpotlightPlacement {
  const [light, setLight] = useState<ScreenBox>(wholeScreen);
  const [place, setPlace] = useState<NotePlace | null>(null);
  const [readyIndex, setReadyIndex] = useState<number | null>(null);
  const arrived = useRef<ScreenBox | null>(null);
  const follow = (target: ScreenBox): void => {
    if (area.current == null || note.current == null) {
      return;
    }
    const goal = lightBox(target, { height: innerHeight, width: innerWidth });
    const nextPlace = notePlace({
      area: area.current.getBoundingClientRect(),
      light: goal,
      note: { height: note.current.offsetHeight, width: note.current.offsetWidth },
    });
    setLight((current) => (isSameBox(current, goal) ? current : goal));
    setPlace((current) => (isSameNotePlace(current, nextPlace) ? current : nextPlace));
    if (arrived.current != null && isSameBox(arrived.current, goal)) {
      setReadyIndex(index);
    }
  };
  const handleArrival = (): void => {
    arrived.current = light;
  };
  return { follow, handleArrival, isReady: readyIndex === index, light, note: place };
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
  follow: (target: ScreenBox) => void;
  handleArrival: () => void;
  isReady: boolean;
  light: ScreenBox;
  note: NotePlace | null;
};
