import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from 'react';
import { fieldset as MovingStage } from 'motion/react-m';
import { useEffect, useEffectEvent, useRef } from 'react';
import '#source/client/design-system/crop-stage.css';
import { noop } from '#source/client/design-system/noop';
import { useStyleProperties } from '#source/client/design-system/style-properties';

const KEY_STEP = 0.04;
const WHEEL_RATE = 0.002;
const keyMoves = new Map<string, StagePoint>([
  ['ArrowDown', { x: 0, y: -KEY_STEP }],
  ['ArrowLeft', { x: KEY_STEP, y: 0 }],
  ['ArrowRight', { x: -KEY_STEP, y: 0 }],
  ['ArrowUp', { x: 0, y: KEY_STEP }],
]);
const still = { x: 0, y: 0 };

export function CropStage({ address, label, onChange, place }: CropStageProps): ReactNode {
  const fingers = useRef(new Map<number, StagePoint>());
  const stage = useRef<HTMLFieldSetElement>(null);
  useWheelZoom(stage, onChange);
  const letGo = ({ pointerId }: PointerEvent): void => {
    fingers.current.delete(pointerId);
  };
  return (
    <MovingStage
      aria-label={label}
      className="crop-stage"
      data-part="crop-stage"
      onKeyDown={(event: KeyboardEvent) => {
        const move = keyMoves.get(event.key);
        if (move != null) {
          event.preventDefault();
          onChange({ move, zoomRate: 1 });
        }
      }}
      onPointerCancel={letGo}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        fingers.current.set(event.pointerId, pointOf(event));
      }}
      onPointerMove={(event) => {
        const change = fingerChange(fingers.current, event);
        if (change != null) {
          onChange(change);
        }
      }}
      onPointerUp={letGo}
      ref={stage}
      tabIndex={0}
    >
      <CropPicture address={address} place={place} />
      <span aria-hidden="true" className="crop-ring" />
    </MovingStage>
  );
}

function CropPicture({ address, place }: CropPictureProps): ReactNode {
  const picture = useStyleProperties<HTMLImageElement>(place);
  return (
    <img
      alt=""
      className="crop-picture"
      data-part="crop-picture"
      draggable={false}
      ref={picture}
      src={address}
    />
  );
}

function fingerChange(
  fingers: Map<number, StagePoint>,
  event: PointerEvent<HTMLElement>,
): CropChange | null {
  const before = fingers.get(event.pointerId);
  if (before == null) {
    return null;
  }
  const spread = spreadOf(fingers);
  const after = pointOf(event);
  fingers.set(event.pointerId, after);
  const share = 1 / (event.currentTarget.clientWidth * fingers.size);
  return {
    move: { x: (after.x - before.x) * share, y: (after.y - before.y) * share },
    zoomRate: spread === 0 ? 1 : spreadOf(fingers) / spread,
  };
}

function pointOf({ clientX, clientY }: PointerEvent): StagePoint {
  return { x: clientX, y: clientY };
}

function spreadOf(fingers: ReadonlyMap<number, StagePoint>): number {
  const [one, other] = fingers.values();
  return one == null || other == null ? 0 : Math.hypot(one.x - other.x, one.y - other.y);
}

function useWheelZoom(
  stage: RefObject<HTMLElement | null>,
  onChange: (change: CropChange) => void,
): void {
  const zoom = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    onChange({ move: still, zoomRate: Math.exp(-event.deltaY * WHEEL_RATE) });
  });
  useEffect(() => {
    const element = stage.current;
    if (element == null) {
      return noop;
    }
    const onWheel = (event: WheelEvent): void => zoom(event);
    element.addEventListener('wheel', onWheel, { passive: false });
    return (): void => element.removeEventListener('wheel', onWheel);
  }, [stage]);
}

export type CropChange = { move: StagePoint; zoomRate: number };

type CropPictureProps = { address: string; place: PicturePlace };

type CropStageProps = CropPictureProps & StageControl;

type PicturePlace = { height: string; left: string; top: string; width: string };

type StageControl = { label: string; onChange: (change: CropChange) => void };

type StagePoint = { x: number; y: number };
