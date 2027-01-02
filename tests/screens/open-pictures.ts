import { openPictures } from '#tests/screens/stored-pictures';

export default async function preparePictures(): Promise<void> {
  await openPictures();
}
