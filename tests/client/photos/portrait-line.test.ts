import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Portrait } from '#source/client/family/portrait';
import { viewState } from '#source/client/app/view-state';
import { personOf, setFamily } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { PortraitKind } from '#source/client/family/portrait';
import { guestFamily } from '#source/client/guest/guest-family';
import { panelHtml } from '#source/client/panel/person-panel';
import { setPhotos } from '#source/client/photos/person-photos';
import { photoBodyHtml } from '#source/client/photos/photo-markup';
import { photoTexts } from '#source/client/texts/photo-texts';
import { withPortrait } from '#tests/support/portrait-people';
import { sampleFamily } from '#tests/support/sample-family';

const ADDRESS = 'https://example.test/painting';
const CREDIT = 'Oil by a <painter>, 1900.';
const FILE = 'documents/portrait-1.webp';
const SHOWN_CREDIT = 'Oil by a &lt;painter&gt;, 1900.';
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

test('shows a portrait on the face and says that it is imagined', () => {
  setFamily(familyWith('grandfather', imagined));
  const panel = panelHtml(personOf('grandfather'));
  expect(monogramHtml('grandfather')).toContain(FILE);
  expect(panel).toContain(FILE);
  expect(panel).toContain(`${photoTexts.imagined} ${SHOWN_CREDIT}`);
  expect(panel).toContain('data-element="open-photo"');
});

test('tells the source of a portrait under the large picture', () => {
  setFamily(familyWith('grandfather', imagined));
  const body = photoBodyHtml(personOf('grandfather'));
  expect(body).toContain(`${photoTexts.imagined} ${SHOWN_CREDIT} City museum.`);
  expect(body).toContain(ADDRESS);
});

test('does not call a photograph imagined', () => {
  setFamily(familyWith('grandfather', { credit: CREDIT, file: FILE, kind: PortraitKind.PHOTO }));
  const body = photoBodyHtml(personOf('grandfather'));
  expect(body).toContain(SHOWN_CREDIT);
  expect(body).not.toContain(photoTexts.imagined);
  expect(body).not.toContain(photoTexts.seeSource);
});

test('leaves the portrait out once the person has a photo', () => {
  setFamily(familyWith('grandfather', imagined));
  setPhotos([{ personId: 'grandfather', version: 'first' }]);
  const panel = panelHtml(personOf('grandfather'));
  expect(panel).toContain('version=first');
  expect(panel).not.toContain(FILE);
  expect(panel).not.toContain(photoTexts.imagined);
  expect(photoBodyHtml(personOf('grandfather'))).not.toContain(SHOWN_CREDIT);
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
  expect(panelHtml(personOf('grandfather'))).not.toContain('portrait-credit');
  expect(photoBodyHtml(personOf('grandfather'))).not.toContain('portrait-credit');
});
