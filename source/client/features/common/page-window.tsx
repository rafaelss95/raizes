import type { ReactNode } from 'react';
import type { WindowProps } from '#source/client/design-system/window';
import { Window } from '#source/client/design-system/window';
import { commonTexts } from '#source/client/texts/common-texts';

export function PageWindow(props: PageWindowProps): ReactNode {
  return (
    <Window
      aside={props.aside}
      back={props.back}
      closeLabel={commonTexts.close}
      cover={props.cover}
      focus={props.focus}
      foot={props.foot}
      height={props.height}
      help={props.help}
      isLive={props.isLive}
      layer={props.layer}
      listKey={props.listKey}
      look={props.look}
      mark={props.mark}
      onTitlePress={props.onTitlePress}
      title={props.title}
      top={props.top}
      topLook={props.topLook}
      valueUse={props.valueUse}
      width={props.width}
    >
      {props.children}
    </Window>
  );
}

type PageWindowProps = Omit<WindowProps, 'closeLabel'>;
