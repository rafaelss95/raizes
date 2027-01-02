import type { MotionValue } from 'motion/react';
import type { ReactNode } from 'react';
import { styleEffect, useTransform } from 'motion/react';
import { span as MovingRing } from 'motion/react-m';
import { useLayoutEffect, useRef } from 'react';
import type { ScreenBox } from '#source/client/design-system/spotlight-placement';
import { ripple, rippling } from '#source/client/design-system/ripple';

export function SpotlightLight({ box, onPress }: SpotlightLightProps): ReactNode {
  const light = useRef<HTMLDivElement>(null);
  const height = useTransform(box, ({ bottom, top }) => bottom - top);
  const left = useTransform(box, (place) => place.left);
  const top = useTransform(box, (place) => place.top);
  const width = useTransform(box, (place) => place.right - place.left);
  useLayoutEffect(
    () =>
      light.current == null ? undefined : styleEffect(light.current, { height, left, top, width }),
    [height, left, top, width],
  );
  return (
    <div
      aria-hidden="true"
      className="spotlight-light"
      data-part="spotlight-light"
      onClick={onPress}
      ref={light}
    >
      <MovingRing animate={ripple} className="spotlight-ripple" transition={rippling} />
    </div>
  );
}

type SpotlightLightProps = { box: MotionValue<ScreenBox>; onPress: () => void };
