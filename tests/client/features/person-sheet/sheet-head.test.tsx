import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Portrait } from '#source/client/family/portrait';
import { setAccessRole } from '#source/client/access/access-role';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { personOf, setFamily } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { PortraitKind } from '#source/client/family/portrait';
import { guestFamily } from '#source/client/guest/guest-family';
import { setPhotos } from '#source/client/photos/person-photos';
import { photoTexts, seePhotoText } from '#source/client/texts/photo-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { buttonNamed } from '#tests/client/windows/served-screen';
import { roleAs } from '#tests/support/access-role';
import { withPortrait } from '#tests/support/portrait-people';
import { sampleFamily } from '#tests/support/sample-family';

const ADDRESS = 'https://example.test/painting';
const CREDIT = 'Oil by a <painter>, 1900.';
const FILE = 'documents/portrait-1.webp';
const imagined: Portrait = {
  address: ADDRESS,
  credit: CREDIT,
  detail: 'City museum.',
  file: FILE,
  kind: PortraitKind.IMAGINED,
};

beforeEach(() => {
  viewState.rootId = 'child';
  setPhotos([]);
});

afterEach(() => setPhotos([]));

function familyWith(id: string, portrait: Portrait): typeof sampleFamily {
  return { ...sampleFamily, people: withPortrait(id, portrait) };
}

function guestPortrait(id: string, portrait: Portrait): Portrait | undefined {
  return guestFamily(familyWith(id, portrait)).people.find((person) => person.id === id)?.portrait;
}

function face(): string {
  return screen.queryByTestId('person-photo')?.style.backgroundImage ?? '';
}

test('shows a portrait on the face and says that it is imagined', () => {
  setFamily(familyWith('grandfather', imagined));
  showSheet('grandfather');
  expect(monogramHtml('grandfather')).toContain(FILE);
  expect(face()).toContain(FILE);
  expect(screen.getByTestId('portrait-credit')).toHaveTextContent(
    `${photoTexts.imagined} ${CREDIT}`,
  );
  const openPhoto = vi.fn<(id: string) => void>();
  registerPageActions({ openPhoto });
  buttonNamed(seePhotoText(personOf('grandfather').name)).click();
  expect(openPhoto).toHaveBeenCalledExactlyOnceWith('grandfather');
});

test('does not call a photograph imagined', () => {
  setFamily(familyWith('grandfather', { credit: CREDIT, file: FILE, kind: PortraitKind.PHOTO }));
  showSheet('grandfather');
  expect(screen.getByTestId('portrait-credit')).toHaveTextContent(CREDIT);
  expect(screen.queryByText(new RegExp(photoTexts.imagined, 'u'))).not.toBeInTheDocument();
});

test('leaves the portrait out once the person has a photo', () => {
  setFamily(familyWith('grandfather', imagined));
  setPhotos([{ personId: 'grandfather', version: 'first' }]);
  showSheet('grandfather');
  expect(face()).toContain('version=first');
  expect(screen.queryByTestId('portrait-credit')).not.toBeInTheDocument();
});

test('sends the picture chosen on the face, also where there is none yet', () => {
  const changePhoto = vi.fn<(id: string, file: File) => void>();
  const file = new File(['picture'], 'face.jpg', { type: 'image/jpeg' });
  registerPageActions({ changePhoto });
  setAccessRole(roleAs(AccessProfile.OWNER));
  setPhotos([{ personId: 'grandfather', version: 'first' }]);
  setFamily(sampleFamily);
  for (const id of ['grandfather', 'father']) {
    showSheet(id);
    fireEvent.change(screen.getByTestId('file'), { target: { files: [file] } });
  }
  expect(changePhoto.mock.calls).toStrictEqual([
    ['grandfather', file],
    ['father', file],
  ]);
});

test('shows a guest the portrait of the living without its credit', () => {
  const open = { file: FILE, kind: PortraitKind.PHOTO };
  expect(guestPortrait('aunt', { ...imagined, kind: PortraitKind.PHOTO })).toStrictEqual(open);
  expect(guestPortrait('grandfather', imagined)).toStrictEqual(imagined);
});

test('hides from a guest a credit that names someone alive', () => {
  const credit = 'Album of Eva do Bosque.';
  expect(guestPortrait('grandfather', { ...imagined, credit })).toStrictEqual({
    address: ADDRESS,
    file: FILE,
    kind: PortraitKind.IMAGINED,
  });
  expect(
    guestPortrait('grandfather', { credit, file: FILE, kind: PortraitKind.PHOTO }),
  ).toStrictEqual({ file: FILE, kind: PortraitKind.PHOTO });
});

test('says nothing about a picture of unknown origin', () => {
  setFamily(familyWith('grandfather', { file: FILE, kind: PortraitKind.PHOTO }));
  showSheet('grandfather');
  expect(screen.queryByTestId('portrait-credit')).not.toBeInTheDocument();
});
