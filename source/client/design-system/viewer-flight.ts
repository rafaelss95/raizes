import type { RefObject } from 'react';
import { useAnimate } from 'motion/react-mini';
import { useCallback, useRef } from 'react';
import type { ScreenArea } from '#source/client/design-system/area-map';
import { flyingEasing } from '#source/client/design-system/easing';
import { noop } from '#source/client/design-system/noop';
import { useMotionReduced } from '#source/client/design-system/use-screen';

enum FlightWay {
  CLOSE = 'close',
  OPEN = 'open',
}

const RESTING = 'translate(0px, 0px) scale(1)';
const durations = { [FlightWay.CLOSE]: 0.32, [FlightWay.OPEN]: 0.42 } satisfies Record<
  FlightWay,
  number
>;

export function useViewerFlight(homeOf: (place: number) => ScreenArea): ViewerFlight {
  const [night, animate] = useAnimate<HTMLDivElement>();
  const strip = useRef<HTMLDivElement>(null);
  const isStill = useMotionReduced();
  const fly = useCallback(
    async (place: number, way: FlightWay): Promise<void> => {
      const page = strip.current?.children[place]?.firstElementChild;
      if (page == null || isStill) {
        return;
      }
      const timing = { duration: durations[way], ease: flyingEasing };
      const away = awayTransform(homeOf(place), page.getBoundingClientRect());
      const isOpening = way === FlightWay.OPEN;
      animate(night.current, { opacity: isOpening ? [0, 1] : [1, 0] }, timing);
      await animate(page, { transform: isOpening ? [away, RESTING] : [RESTING, away] }, timing);
    },
    [animate, homeOf, isStill, night],
  );
  const openAt = useCallback(
    (place: number) => {
      const element = strip.current;
      if (element != null) {
        element.scrollLeft = place * element.clientWidth;
        fly(place, FlightWay.OPEN).catch(noop);
      }
    },
    [fly],
  );
  return {
    closeAt: useCallback((place) => fly(place, FlightWay.CLOSE), [fly]),
    night,
    openAt,
    strip,
  };
}

function awayTransform(home: ScreenArea, { left, top, width }: DOMRect): string {
  const scale = home.width / Math.max(1, width);
  return `translate(${String(home.x - left)}px, ${String(home.y - top)}px) scale(${String(scale)})`;
}

export type ViewerFlight = {
  closeAt: (place: number) => Promise<void>;
  night: RefObject<HTMLDivElement>;
  openAt: (place: number) => void;
  strip: RefObject<HTMLDivElement | null>;
};
