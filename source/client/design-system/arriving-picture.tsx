import type { ReactNode } from 'react';
import { img as MovingPicture } from 'motion/react-m';
import { smoothEasing } from '#source/client/design-system/easing';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import '#source/client/design-system/arriving-picture.css';

const arrival = { duration: 0.52, ease: smoothEasing } as const;
const start = { opacity: 0, transform: 'translateY(18px) scale(0.96)' };
const rest = { opacity: 1, transform: 'translateY(0px) scale(1)' };

export function ArrivingPicture(props: ArrivingPictureProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <div className="picture-card">
      {props.picture == null ? null : (
        <MovingPicture
          alt={props.picture.description}
          animate={rest}
          className="arriving-picture"
          height={props.height}
          initial={isStill ? false : start}
          key={props.picture.address}
          src={props.picture.address}
          transition={arrival}
          width={props.width}
        />
      )}
      <p className="picture-hint">{props.hint}</p>
    </div>
  );
}

type ArrivingPictureProps = PictureContent & PictureSize;

type PictureContent = { hint: string; picture: ShownPicture | null };

type PictureSize = { height: number; width: number };

type ShownPicture = { address: string; description: string };
