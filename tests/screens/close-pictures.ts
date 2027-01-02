import type { FullConfig } from '@playwright/test';
import { storePictures } from '#tests/screens/stored-pictures';

export default async function closePictures({ updateSnapshots }: FullConfig): Promise<void> {
  if (updateSnapshots === 'all' || updateSnapshots === 'changed') {
    await storePictures();
  }
}
