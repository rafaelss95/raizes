import type { ReactNode } from 'react';
import { Box } from '#source/client/design-system/layout';
import { SmallNote, SmallNoteLook } from '#source/client/design-system/small-note';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { ToldReason } from '#source/client/features/common/told-reason';
import { WeakLinks } from '#source/client/features/common/weak-links';
import { SheetLine } from '#source/client/features/person-sheet/sheet-line';
import { shownKinship } from '#source/client/panel/shown-kinship';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

export function KinshipLine({ personId }: KinshipLineProps): ReactNode {
  const kinship = shownKinship(personId);
  if (kinship == null) {
    return null;
  }
  const { level, otherDegrees, text, weakLinks } = kinship;
  return (
    <SheetLine label={confidenceTexts.heading}>
      <Box>
        <GlossaryText>{text}</GlossaryText>
      </Box>
      {otherDegrees.length === 0 ? null : (
        <ToldReason>
          {confidenceTexts.otherDegrees(listedText(otherDegrees), otherDegrees.length)}
        </ToldReason>
      )}
      <SmallNote look={SmallNoteLook.LEVEL}>
        <GlossaryText>{confidenceTexts.levels[level]}</GlossaryText>
      </SmallNote>
      {weakLinks.length === 0 ? null : (
        <>
          <ToldReason>{confidenceTexts.weakWay}</ToldReason>
          <WeakLinks links={weakLinks} />
        </>
      )}
    </SheetLine>
  );
}

type KinshipLineProps = { personId: string };
