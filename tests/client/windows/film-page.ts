import { screen } from '@testing-library/react';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { settled, settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { writtenFamily } from '#tests/support/written-family';

export async function pressButton(name: string): Promise<void> {
  await settled(() => screen.getByRole('button', { name }).click());
}

export function showFilmPage(start: () => void): void {
  showScreenPage();
  preferMotion(MotionPreference.REDUCED);
  settledAtOnce(start);
  setFamily(writtenFamily());
  setViewer('child');
}
