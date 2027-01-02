import type { ReactNode } from 'react';
import type { CountedPin } from '#source/client/scenes/map/map-picture';
import { MapPinButton, PinLook } from '#source/client/design-system/map-pin';
import { sideColor } from '#source/client/scenes/map/map-people';
import { chooseGroup } from '#source/client/scenes/map/map-sheets';
import { mapCopy } from '#source/client/texts/map-texts';

export function MapPlacePin({ pin }: MapPlacePinProps): ReactNode {
  const { count, group, isChosen, name } = pin;
  const { diameter, isProbable, names, personIds, side, x, y } = group;
  const [fullName = ''] = names;
  return (
    <MapPinButton
      count={count}
      isChosen={isChosen}
      label={`${fullName}, ${mapCopy.people(personIds.size)}`}
      look={isProbable ? PinLook.PROBABLE : PinLook.SURE}
      name={
        name == null
          ? null
          : { left: name.bounds.left - x, text: name.text, top: name.bounds.top - y }
      }
      onPress={() => chooseGroup(group)}
      place={{ color: sideColor(side), diameter, x, y }}
    />
  );
}

type MapPlacePinProps = { pin: CountedPin };
