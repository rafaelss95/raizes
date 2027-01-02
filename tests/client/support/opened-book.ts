import { screen, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { startBook } from '#source/client/scenes/book/book-window';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { drawOnFakeCanvases } from '#tests/client/support/drawn-canvases';
import { FakeSizeObserver } from '#tests/client/support/fake-size-observer';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { animateScreen } from '#tests/client/support/screen-animations';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';
import { everythingStored } from '#tests/support/stored-book';

export async function closeBook(): Promise<void> {
  await settled(() => closeWindow(WindowName.BOOK));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

export async function openBook({
  family = sceneFamily,
  motion = MotionPreference.FREE,
  stored = everythingStored,
  value = '',
}: OpenedBook = {}): Promise<void> {
  showScreenPage();
  preferMotion(motion);
  for (const [key, text] of Object.entries(stored)) {
    localStorage.setItem(key, text);
  }
  setFamily(family);
  viewState.rootId = family.startPersonId;
  drawOnFakeCanvases();
  animateScreen();
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('ResizeObserver', FakeSizeObserver);
  await settled(startBook);
  await openBookAgain(value);
}

export async function openBookAgain(value = ''): Promise<void> {
  await settled(() => pageAction('openBook')(value));
}

export async function press(name: RegExp | string): Promise<void> {
  await settled(() => screen.getByRole('button', { name }).click());
}

type OpenedBook = {
  family?: Family;
  motion?: MotionPreference;
  stored?: Record<string, string>;
  value?: string;
};
