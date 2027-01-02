import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { SheetFace } from '#source/client/design-system/sheet-face';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { canChangePhoto, hasPhoto, hasPicture } from '#source/client/photos/person-photos';
import { changePhotoText, seePhotoText } from '#source/client/texts/photo-texts';

const ACCEPTED_FILES = 'image/*';

export function SheetPhoto({ person: { id, name } }: SheetPhotoProps): ReactNode {
  const canChange = canChangePhoto(id);
  const face = <FamilyMonogram personId={id} />;
  const label = changePhotoText(name, hasPhoto(id));
  const change = (file: File): void => pageAction('changePhoto')(id, file);
  if (!hasPicture(id)) {
    return canChange ? (
      <SheetFace.Choice accept={ACCEPTED_FILES} label={label} onChoose={change}>
        {face}
      </SheetFace.Choice>
    ) : (
      <SheetFace.Root>{face}</SheetFace.Root>
    );
  }
  return (
    <SheetFace.Root>
      <SheetFace.View label={seePhotoText(name)} onPress={() => pageAction('openPhoto')(id)}>
        {face}
      </SheetFace.View>
      {canChange ? (
        <SheetFace.Camera accept={ACCEPTED_FILES} label={label} onChoose={change} />
      ) : null}
    </SheetFace.Root>
  );
}

type SheetPhotoProps = { person: Person };
