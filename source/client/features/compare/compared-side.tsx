import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import type { Reading } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import { CompareSide } from '#source/client/design-system/compare-side';
import { DocumentSheet } from '#source/client/features/compare/document-sheet';
import { waitTextOf } from '#source/client/scenes/compare/shown-sheet';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { changeDocumentText, compareTexts } from '#source/client/texts/compare-texts';

export function ComparedSide(props: ComparedSideProps): ReactNode {
  const { familyDocument, number, onPick, reading, returnCount } = props;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (returnCount > 0) {
      button.current?.focus({ preventScroll: true });
    }
  }, [returnCount]);
  if (familyDocument == null) {
    return (
      <CompareSide.Root picture={PictureState.WAITING}>
        <CompareSide.Choice
          button={button}
          label={compareTexts.choose}
          note={null}
          onPress={onPick}
          title={compareTexts.choose}
        />
        <CompareSide.Table>
          <CompareSide.Wait onPress={onPick}>{waitTextOf(PictureState.WAITING)}</CompareSide.Wait>
        </CompareSide.Table>
        <CompareSide.Text />
      </CompareSide.Root>
    );
  }
  const { id, title } = familyDocument;
  return (
    <DocumentSheet familyDocument={familyDocument} key={id} number={number} reading={reading}>
      <CompareSide.Choice
        button={button}
        label={changeDocumentText(title)}
        note={ownerAndYear(familyDocument)}
        onPress={onPick}
        title={title}
      />
      {reading == null ? null : (
        <CompareSide.Says label={compareTexts.says}>{reading.text}</CompareSide.Says>
      )}
    </DocumentSheet>
  );
}

type ComparedSideProps = {
  familyDocument: FamilyDocument | null;
  number: number;
  onPick: () => void;
  reading: Reading | null;
  returnCount: number;
};
