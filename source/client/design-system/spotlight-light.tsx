import type { ReactNode } from 'react';
import { div as Moving, span as MovingRing } from 'motion/react-m';
import type { ScreenBox } from '#source/client/design-system/spotlight-placement';
import { ripple, rippling } from '#source/client/design-system/ripple';

const following = { damping: 35, stiffness: 300, type: 'spring' } as const;

export function SpotlightLight({ box, onArrive, onPress }: SpotlightLightProps): ReactNode {
  return (
    <Moving
      animate={placeOf(box)}
      aria-hidden="true"
      className="spotlight-light"
      data-part="spotlight-light"
      initial={placeOf({ bottom: innerHeight, left: 0, right: innerWidth, top: 0 })}
      onAnimationComplete={onArrive}
      onClick={onPress}
      transition={following}
    >
      <MovingRing animate={ripple} className="spotlight-ripple" transition={rippling} />
    </Moving>
  );
}

function placeOf({ bottom, left, right, top }: ScreenBox): LightPlace {
  return { height: bottom - top, left, top, width: right - left };
}

type LightPlace = { height: number; left: number; top: number; width: number };

type SpotlightLightProps = { box: ScreenBox; onArrive: () => void; onPress: () => void };
