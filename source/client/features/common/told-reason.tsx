import type { ReactNode } from 'react';
import { LinkReason } from '#source/client/design-system/link-reason';
import { GlossaryText } from '#source/client/features/common/glossary-area';

export function ToldReason({ children, label }: ToldReasonProps): ReactNode {
  return (
    <LinkReason label={label}>
      <GlossaryText>{children}</GlossaryText>
    </LinkReason>
  );
}

type ToldReasonProps = { children: string; label?: string | undefined };
