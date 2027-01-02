import type { ReactNode } from 'react';
import type { FamilyButtonLook } from '#source/client/views/fan-families';
import { FamilyButton } from '#source/client/design-system/reading/family-button';

export function FanFamilyButtons({ buttons, litIds }: FanFamilyButtonsProps): ReactNode {
  return buttons.map(({ color, id, label }, order) => (
    <FamilyButton
      color={color}
      isPressed={litIds.includes(id)}
      key={id}
      order={order}
      personId={id}
    >
      {label}
    </FamilyButton>
  ));
}

type FanFamilyButtonsProps = {
  buttons: ReadonlyArray<FamilyButtonLook>;
  litIds: ReadonlyArray<string>;
};
