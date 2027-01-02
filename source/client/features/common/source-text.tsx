import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { ChipButton } from '#source/client/design-system/chip-button';
import { BadgeTone, NoteBadge } from '#source/client/design-system/note-badge';
import { OutsideLink, TextLink } from '#source/client/design-system/text-link';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { textWithTellers } from '#source/client/panel/people-in-text';
import { sourceLink, SourceKind } from '#source/client/panel/source-links';
import { documentTexts } from '#source/client/texts/documents-texts';

export function SourceText({ source }: SourceTextProps): ReactNode {
  const { openDocument } = useLinkActions();
  const link = sourceLink(source);
  switch (link.kind) {
    case SourceKind.DOCUMENT:
      return (
        <>
          <TextLink onPress={() => openDocument(link.document.id)}>{link.text}</TextLink>
          {link.document.isClue === true ? (
            <NoteBadge label={documentTexts.clue} tone={BadgeTone.WARNING} />
          ) : null}
        </>
      );
    case SourceKind.PAGE:
      return <OutsideLink address={link.address}>{link.text}</OutsideLink>;
    case SourceKind.TEXT:
      return <TextWithTellers text={link.text} />;
  }
}

function TextWithTellers({ text }: TextWithTellersProps): ReactNode {
  const { openPerson } = useLinkActions();
  return textWithTellers(text).map(({ personId, text: part }, index) => {
    const key = `${String(index)} ${part}`;
    return personId == null ? (
      <Fragment key={key}>{part}</Fragment>
    ) : (
      <ChipButton key={key} onPress={() => openPerson(personId)}>
        {part}
      </ChipButton>
    );
  });
}

type SourceTextProps = { source: string };

type TextWithTellersProps = { text: string };
