import type { ReactNode } from 'react';
import type { PathLink } from '#source/client/family/proven-path';
import { ChipGroup, NotedChip } from '#source/client/design-system/chip-button';
import { MoreFold } from '#source/client/design-system/more-fold';
import { weakLinkWords } from '#source/client/family/weak-link-words';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { panelCopy } from '#source/client/texts/panel-texts';

const SHOWN_LINK_COUNT = 2;

export function WeakLinks({ links }: WeakLinksProps): ReactNode {
  const hidden = links.slice(SHOWN_LINK_COUNT);
  return (
    <>
      <LinkChips links={links.slice(0, SHOWN_LINK_COUNT)} />
      {hidden.length === 0 ? null : (
        <MoreFold label={panelCopy.seeMore(hidden.length)}>
          <LinkChips links={hidden} />
        </MoreFold>
      )}
    </>
  );
}

function LinkChips({ links }: WeakLinksProps): ReactNode {
  const { openPerson } = useLinkActions();
  return (
    <ChipGroup>
      {links.map((link) => {
        const { note, text } = weakLinkWords(link);
        return (
          <NotedChip
            key={`${link.childId} ${link.parentId}`}
            note={note}
            onPress={() => openPerson(link.childId)}
            personId={link.childId}
          >
            {text}
          </NotedChip>
        );
      })}
    </ChipGroup>
  );
}

type WeakLinksProps = { links: ReadonlyArray<PathLink> };
