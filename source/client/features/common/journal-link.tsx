import type { ReactNode } from 'react';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { journalTexts } from '#source/client/texts/journal-texts';

export function JournalLink({ address }: JournalLinkProps): ReactNode {
  return address.length === 0 ? null : (
    <OutsideLink address={address} look={OutsideLinkLook.JOURNAL}>
      {journalTexts.seeSource}
    </OutsideLink>
  );
}

type JournalLinkProps = { address: string };
