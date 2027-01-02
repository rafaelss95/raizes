import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { SourceLink } from '#source/client/panel/source-links';
import { ChipButton } from '#source/client/design-system/chip-button';
import { LockDrawing } from '#source/client/design-system/lock-drawing';
import { MediaBadges } from '#source/client/design-system/media-card';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { TextLink } from '#source/client/design-system/text-link';
import { isLockedDocument } from '#source/client/family/document-access';
import { clueBadges } from '#source/client/features/common/document-picture';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { textWithTellers } from '#source/client/panel/people-in-text';
import { sourceLink, SourceKind } from '#source/client/panel/source-links';

export function LinkText({ link }: LinkTextProps): ReactNode {
  const { openDocument } = useLinkActions();
  switch (link.kind) {
    case SourceKind.DOCUMENT:
      return (
        <>
          <TextLink onPress={() => openDocument(link.document.id)}>
            {isLockedDocument(link.document) ? (
              <>
                <LockDrawing />{' '}
              </>
            ) : null}
            {link.text}
          </TextLink>
          {link.hasClueBadge ? <MediaBadges badges={clueBadges(link.document)} /> : null}
        </>
      );
    case SourceKind.PAGE:
      return (
        <OutsideLink address={link.address} look={OutsideLinkLook.SOURCE}>
          {link.text}
        </OutsideLink>
      );
    case SourceKind.TEXT:
      return <TextWithTellers text={link.text} />;
  }
}

export function SourceText({ source }: SourceTextProps): ReactNode {
  return <LinkText link={sourceLink(source)} />;
}

function TextWithTellers({ text }: TextWithTellersProps): ReactNode {
  const { openPerson } = useLinkActions();
  return textWithTellers(text).map(({ personId, text: part }, index) => {
    const key = `${String(index)} ${part}`;
    return personId == null ? (
      <Fragment key={key}>
        <GlossaryText>{part}</GlossaryText>
      </Fragment>
    ) : (
      <ChipButton key={key} onPress={() => openPerson(personId)} personId={personId}>
        {part}
      </ChipButton>
    );
  });
}

type LinkTextProps = { link: SourceLink };

type SourceTextProps = { source: string };

type TextWithTellersProps = { text: string };
