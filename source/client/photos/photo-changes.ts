import type { PhotoCrop } from '#source/client/photos/photo-crop';
import type { PhotoPicture } from '#source/client/photos/photo-picture';
import { forgetPhoto, rememberPhoto } from '#source/client/photos/person-photos';
import { pictureJpeg } from '#source/client/photos/photo-picture';
import { removePhoto, sendPhoto } from '#source/client/photos/photos-client';
import { photoTexts } from '#source/client/texts/photo-texts';

export async function photoRemoval(personId: string): Promise<string | null> {
  const failure = await removePhoto(personId);
  if (failure == null) {
    forgetPhoto(personId);
  }
  return failure;
}

export async function photoSaving(
  personId: string,
  picture: PhotoPicture,
  crop: PhotoCrop,
): Promise<string | null> {
  const jpeg = await pictureJpeg(picture, crop);
  if (jpeg == null) {
    return photoTexts.unreadable;
  }
  const { failure, photo } = await sendPhoto(personId, jpeg);
  if (photo != null) {
    rememberPhoto(photo);
  }
  return failure;
}
