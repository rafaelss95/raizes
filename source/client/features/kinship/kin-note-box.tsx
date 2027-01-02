import type { ReactNode } from 'react';
import type { KinNote } from '#source/client/kinship-window/kin-note';
import { KinBox } from '#source/client/design-system/kin-box';
import { Paragraph } from '#source/client/design-system/typography';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';

export function KinNoteBox({ note: { licenses, text, title } }: KinNoteBoxProps): ReactNode {
  const { openDocument } = useLinkActions();
  return (
    <KinBox.Root title={title}>
      <Paragraph>{text}</Paragraph>
      {licenses.map(({ documentId, sentence }) => (
        <Paragraph key={documentId}>
          {sentence}{' '}
          <KinBox.Source onPress={() => openDocument(documentId)}>
            {kinCoupleTexts.seeRecord}
          </KinBox.Source>
        </Paragraph>
      ))}
    </KinBox.Root>
  );
}

type KinNoteBoxProps = { note: KinNote };
