import type { ReactNode } from 'react';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { FileButton } from '#source/client/design-system/file-field';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { firstName } from '#source/client/family/names';
import { chosenFile, PICTURE_FILES } from '#source/client/photos/chosen-file';
import { hasPhoto } from '#source/client/photos/person-photos';
import { photoTexts, removeQuestionText } from '#source/client/texts/photo-texts';

export function ChoiceFoot({ onAskRemoval, personId }: ChoiceFootProps): ReactNode {
  const isChange = hasPhoto(personId);
  return (
    <>
      {isChange ? <Button onPress={onAskRemoval}>{photoTexts.remove}</Button> : null}
      <FileButton accept={PICTURE_FILES} onChoose={(file) => chosenFile.change(file)}>
        {isChange ? photoTexts.change : photoTexts.choose}
      </FileButton>
    </>
  );
}

export function CropFoot({ onCancel, onSave }: CropFootProps): ReactNode {
  return (
    <>
      <Button onPress={onCancel}>{photoTexts.cancel}</Button>
      <Button look={ButtonLook.PRIMARY} onPress={onSave}>
        {photoTexts.send}
      </Button>
    </>
  );
}

export function RemovalFoot({ onCancel, onRemove, personId }: RemovalFootProps): ReactNode {
  return (
    <>
      <Paragraph size={TextSize.SIZE_15}>{removeQuestionText(firstName(personId))}</Paragraph>
      <Button look={ButtonLook.DANGER} onPress={onRemove}>
        {photoTexts.remove}
      </Button>
      <Button onPress={onCancel}>{photoTexts.cancel}</Button>
    </>
  );
}

type ChoiceFootProps = { onAskRemoval: () => void; personId: string };

type CropFootProps = { onCancel: () => void; onSave: () => void };

type RemovalFootProps = { onCancel: () => void; onRemove: () => void; personId: string };
