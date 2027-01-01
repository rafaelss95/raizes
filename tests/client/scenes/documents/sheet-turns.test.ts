import { afterEach, expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-dialog';
import { sheetPlaceText } from '#source/client/texts/documents-texts';
import {
  pageElement,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

async function openFirst(documents: ReadonlyArray<FamilyDocument>): Promise<void> {
  setFamily({ ...sceneFamily, documents });
  showFakePage();
  startDocuments();
  const [first = sampleDocument] = documents;
  pageAction('openDocument')(first.id);
  await passTime(1000);
}

function partOf(id: string, page: number): FamilyDocument {
  const sheetAddresses = [`https://example.test/${id}/1`, `https://example.test/${id}/2`];
  return { ...sampleDocument, id, sheetAddresses, title: `Will of Gil, folha ${String(page)}` };
}

afterEach(async () => {
  pressKey('Escape');
  await passTime(500);
});

test('goes on to the next part of the same document, and back', async () => {
  await openFirst(['first', 'second'].map((id, index) => partOf(id, index + 1)));
  const turns: string[] = [];
  const buttons = ['next', 'next', 'next', 'previous', 'previous'];
  for (const button of buttons) {
    pageElement(`document-${button}-sheet`).fire('click');
    await passTime(1000);
    turns.push(pageElement('document-sheet-place').textContent);
  }
  const places = [2, 3, 4, 3, 2];
  expect(turns).toStrictEqual(places.map((place) => sheetPlaceText(place, 4)));
  expect(pageElement('document-link').href).toBe('https://example.test/first/2');
});

test('hides the buttons that turn a single sheet', async () => {
  const sheets = sampleDocument.sheets.slice(0, 1);
  await openFirst([{ ...sampleDocument, passages: [], sheets }]);
  expect(pageElement('document-sheets').hidden).toBe(true);
});
