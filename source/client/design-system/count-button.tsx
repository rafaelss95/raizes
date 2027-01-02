import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { IconPressable } from '#source/client/design-system/button';
import '#source/client/design-system/count-button.css';

export function CountButton(props: CountButtonProps): ReactNode {
  return (
    <IconPressable
      className="button count-button icon-button"
      isExpanded={props.isExpanded}
      label={props.label}
      onPress={props.onPress}
    >
      <props.icon size={19} weight={1.8} />
      {props.count == null ? null : (
        <span aria-hidden="true" className="count-button-badge">
          {props.count}
        </span>
      )}
    </IconPressable>
  );
}

type CountButtonProps = {
  count: string | null;
  icon: IconComponent;
  isExpanded: boolean;
  label: string;
  onPress: () => void;
};
