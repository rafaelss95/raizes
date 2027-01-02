import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export enum PinLook {
  PROBABLE = 'probable',
  SURE = 'sure',
}

export function MapPins({ children }: MapPinsProps): ReactNode {
  return <div className="map-pins">{children}</div>;
}

export function MapPinButton(props: MapPinButtonProps): ReactNode {
  const { count, isChosen, label, look, name, onPress, place } = props;
  const reference = useStyleProperties<HTMLButtonElement>({
    '--name-left': inPixels(name?.left),
    '--name-top': inPixels(name?.top),
    '--pin-color': place.color,
    '--pin-diameter': inPixels(place.diameter),
    transform: `translate(${inPixels(place.x)}, ${inPixels(place.y)})`,
  });
  return (
    <button
      aria-current={isChosen}
      aria-label={label}
      className="map-pin"
      data-look={look}
      onClick={onPress}
      ref={reference}
      type="button"
    >
      <span className="map-pin-count" data-part="map-pin-count">
        {count}
      </span>
      {name == null ? null : <span className="map-pin-name">{name.text}</span>}
    </button>
  );
}

function inPixels(length = 0): string {
  return `${String(length)}px`;
}

type MapPinButtonProps = {
  count: string;
  isChosen: boolean;
  label: string;
  look: PinLook;
  name: PinName | null;
  onPress: () => void;
  place: PinPlace;
};

type MapPinsProps = { children: ReactNode };

type PinName = { left: number; text: string; top: number };

type PinPlace = { color: string; diameter: number; x: number; y: number };
