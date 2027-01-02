import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { PaperStrip, PaperStripLook } from '#source/client/design-system/paper-strip';
import { shownHandwriting } from '#source/client/family/handwriting';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { openPaperText, stripDescription } from '#source/client/texts/lineage-texts';
import { handwritingNote } from '#source/client/texts/panel-texts';

export function HandwritingStrip({ person: { id, name } }: HandwritingStripProps): ReactNode {
  const { openDocument } = useLinkActions();
  const written = shownHandwriting(id);
  if (written == null) {
    return null;
  }
  const { document, strip } = written;
  return (
    <PaperStrip
      description={stripDescription(name)}
      label={openPaperText(document.title)}
      look={PaperStripLook.SHEET}
      note={handwritingNote(document.year)}
      onPress={() => openDocument(document.id)}
      picture={strip}
    />
  );
}

type HandwritingStripProps = { person: Person };
