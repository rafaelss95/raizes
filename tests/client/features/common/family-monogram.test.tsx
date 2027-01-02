import { within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { ReactWindow } from '#tests/client/windows/react-windows';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { UNKNOWN_KEY } from '#source/client/family/ancestor-origins';
import { LifeFact } from '#source/client/family/family-types';
import { startKinship } from '#source/client/kinship-window/kinship-window';
import { startOrigins } from '#source/client/origins/origins-window';
import { setPhotos } from '#source/client/photos/person-photos';
import { startPhoto } from '#source/client/photos/photo-window';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { openReactWindow } from '#tests/client/windows/react-windows';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';

const TODAY = '2027-05-10T12:00';
const birthday = { isDeceased: false, shortBirth: 'n. 10/05/1990' };
const birthPlace = { fact: LifeFact.BIRTH, label: 'Born', place: 'Porto, Portugal' };
const family = familyWith({
  ...Object.fromEntries(sampleFamily.people.map(({ id }) => [id, birthday])),
  grandfather: { ...birthday, places: [birthPlace] },
});

function startPhotoOfAunt(): void {
  setPhotos([{ personId: 'aunt', version: 'first' }]);
  startPhoto();
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(TODAY), toFake: ['Date'] });
  viewState.rootId = 'child';
  showScreenPage();
  showAddress('/');
  return (): void => {
    setPhotos([]);
    vi.useRealTimers();
  };
});

test.each<ReactWindow>([
  { family, name: WindowName.KINSHIP, start: startKinship, value: 'child,aunt' },
  { family, name: WindowName.ORIGINS, start: startOrigins, value: '' },
  { family, name: WindowName.ORIGINS, start: startOrigins, value: UNKNOWN_KEY },
  { family, name: WindowName.PHOTO, start: startPhotoOfAunt, value: 'aunt' },
])('puts the birthday flower on each face of $name $value', async (shown) => {
  const element = await openReactWindow(shown);
  const faces = within(element).getAllByTestId('avatar');
  const flowerCounts = faces.map((face) => within(face).queryAllByTestId('flower').length);
  expect(flowerCounts).toStrictEqual(faces.map(() => 1));
  await settled(() => closeWindow(shown.name));
});
