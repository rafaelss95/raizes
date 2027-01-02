import type { ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import { AvatarPhoto } from '#source/client/design-system/avatar';
import { flyingEasing, linearEasing } from '#source/client/design-system/easing';
import { MotionEnd, playMotion } from '#source/client/design-system/element-motion';
import { useStyleProperties } from '#source/client/design-system/style-properties';

const LANDING_SHARE = 0.8;

export function FlyingFace(props: FlyingFaceProps): ReactNode {
  const { arrival, delay, departure, duration, photo } = props;
  const face = useStyleProperties<HTMLSpanElement>({ '--color': props.color });
  useLayoutEffect(() => {
    if (face.current == null) {
      return;
    }
    playMotion(
      face.current,
      { transform: [departure, arrival] },
      { curve: flyingEasing, delay, duration: duration * LANDING_SHARE, end: MotionEnd.KEPT },
    );
    playMotion(
      face.current,
      { opacity: [1, 1, 0] },
      {
        curve: linearEasing,
        delay,
        duration,
        end: MotionEnd.KEPT,
        opacityTimes: [0, LANDING_SHARE, 1],
      },
    );
  }, [arrival, delay, departure, duration, face]);
  return (
    <span className="ghost" data-part="ghost" ref={face}>
      {props.letters}
      {photo == null ? null : <AvatarPhoto address={photo} />}
    </span>
  );
}

type FlyingFaceProps = {
  arrival: string;
  color: string;
  delay: number;
  departure: string;
  duration: number;
  letters: string;
  photo: string | null;
};
