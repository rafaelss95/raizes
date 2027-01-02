import type { ReactNode } from 'react';
import type { CropChange } from '#source/client/design-system/crop-stage';
import type { PhotoStatus } from '#source/client/features/photos/use-photo-editing';
import type { PhotoCrop } from '#source/client/photos/photo-crop';
import type { PhotoPicture } from '#source/client/photos/photo-picture';
import { CenteredBody } from '#source/client/design-system/centered-body';
import { CropStage } from '#source/client/design-system/crop-stage';
import { FormStatus, StatusTone } from '#source/client/design-system/form';
import { RangeField } from '#source/client/design-system/range-field';
import { cropStyle, LARGEST_ZOOM, movedCrop, zoomedCrop } from '#source/client/photos/photo-crop';
import { photoTexts } from '#source/client/texts/photo-texts';

export function PhotoCropping({ crop, onCrop, picture, status }: PhotoCroppingProps): ReactNode {
  const { address, size } = picture;
  return (
    <CenteredBody>
      <CropStage
        address={address}
        label={photoTexts.cropLabel}
        onChange={({ move, zoomRate }: CropChange) =>
          onCrop((before) =>
            zoomedCrop(movedCrop(before, size, move), size, before.zoom * zoomRate),
          )
        }
        place={cropStyle(crop, size)}
      />
      <RangeField
        label={photoTexts.zoom}
        largest={LARGEST_ZOOM}
        onChange={(zoom) => onCrop((before) => zoomedCrop(before, size, zoom))}
        smallest={1}
        step={0.01}
        value={crop.zoom}
      />
      <FormStatus
        text={status?.text ?? photoTexts.cropHint}
        tone={status?.tone ?? StatusTone.QUIET}
      />
    </CenteredBody>
  );
}

type PhotoCroppingProps = {
  crop: PhotoCrop;
  onCrop: (change: (crop: PhotoCrop) => PhotoCrop) => void;
  picture: PhotoPicture;
  status: PhotoStatus | null;
};
