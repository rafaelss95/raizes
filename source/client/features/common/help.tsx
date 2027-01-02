import type { ReactNode } from 'react';
import { HelpNote } from '#source/client/design-system/help-note';
import { panelCopy } from '#source/client/texts/panel-texts';

export function HelpLabel({ children, label, text, textId }: HelpLabelProps): ReactNode {
  return (
    <HelpNote.Row text={text ?? label} textId={textId}>
      <HelpButton label={label}>{children}</HelpButton>
    </HelpNote.Row>
  );
}

function HelpButton({ children, label }: HelpProps): ReactNode {
  return (
    <HelpNote.Button label={panelCopy.helpWith(label)} mark={panelCopy.questionMark}>
      {children}
    </HelpNote.Button>
  );
}

type HelpLabelProps = HelpProps & LabelText;

type HelpProps = { children: ReactNode; label: string };

type LabelText = { text?: string; textId?: string };
