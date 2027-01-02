import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { ChoicePills, ChoicePillsLook } from '#source/client/design-system/choice-pills';
import { ReaderText } from '#source/client/design-system/reader-text';
import { DocumentAccess, isReservedDocument } from '#source/client/family/document-access';
import { changedLevel } from '#source/client/scenes/documents/changed-level';
import { documentLevelTexts } from '#source/client/texts/documents-texts';

const { everyone, everyoneNote, failure, legend, reserved, reservedNote } = documentLevelTexts;
const levels = [
  { text: everyone, value: DocumentAccess.FAMILY },
  { isLocked: true, text: reserved, value: DocumentAccess.RESERVED },
] as const;

export function DocumentLevelChoice({ familyDocument }: DocumentLevelChoiceProps): ReactNode {
  const { access = DocumentAccess.FAMILY, id } = familyDocument;
  const [chosen, setChosen] = useState(access);
  const save = async (wanted: DocumentAccess): Promise<void> => {
    const isChanged = await changedLevel(id, wanted);
    setChosen(isChanged ? wanted : chosen);
  };
  const choose = (wanted: DocumentAccess): void => {
    if (wanted === chosen) {
      return;
    }
    setChosen(wanted);
    save(wanted).catch(() => pageAction('showToast')(failure));
  };
  return (
    <ReaderText.Level
      legend={legend}
      note={isReservedDocument({ access: chosen }) ? reservedNote : everyoneNote}
    >
      <ChoicePills
        chosen={chosen}
        label={legend}
        look={ChoicePillsLook.LEVEL}
        onChoose={choose}
        options={levels}
      />
    </ReaderText.Level>
  );
}

type DocumentLevelChoiceProps = { familyDocument: FamilyDocument };
