import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import '#source/client/design-system/count-button.css';

export function CountButton(props: CountButtonProps): ReactNode {
  return (
    <button
      aria-expanded={props.isExpanded}
      aria-label={props.label}
      className="button count-button icon-button"
      data-label={props.label}
      onClick={props.onPress}
      type="button"
    >
      <props.icon size={19} weight={1.8} />
      {props.count == null ? null : (
        <span aria-hidden="true" className="count-button-badge">
          {props.count}
        </span>
      )}
    </button>
  );
}

type CountButtonProps = {
  count: string | null;
  icon: IconComponent;
  isExpanded: boolean;
  label: string;
  onPress: () => void;
};
