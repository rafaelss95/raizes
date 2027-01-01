import { beforeEach, expect, test, vi } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { personOf, setFamily } from '#source/client/family/family-store';
import {
  documentCardHtml,
  documentsOf,
  linksWithoutDocument,
  personDocumentHtml,
} from '#source/client/scenes/documents/document-cards';
import { oldTextHtml } from '#source/client/scenes/documents/document-page';
import { documentTexts, originalBookText } from '#source/client/texts/documents-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

beforeEach(() => {
  vi.stubGlobal('location', new URL('https://example.com/'));
  setFamily(sceneFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('writes the card of a document', () => {
  const card = documentCardHtml(sampleDocument);
  expect(card).toContain('data-document="book"');
  expect(card).not.toContain(documentTexts.clue);
  expect(documentCardHtml({ ...sampleDocument, isClue: true })).toContain(documentTexts.clue);
});

test('puts a lock over the picture of a reserved document that the reader may open', () => {
  const seal = `aria-label="${documentTexts.reserved}"`;
  expect(documentCardHtml(sampleDocument)).not.toContain(seal);
  const reserved = { ...sampleDocument, access: DocumentAccess.RESERVED };
  expect(documentCardHtml(reserved)).toContain(seal);
  const locked = { ...sampleDocument, access: DocumentAccess.LOCKED };
  expect(documentCardHtml(locked)).not.toContain(seal);
});

test('shows the documents of a person', () => {
  expect(documentsOf('grandfather').map((own) => personDocumentHtml(own))).toStrictEqual([
    expect.stringContaining(originalBookText('1900')),
  ]);
  expect(documentsOf('child')).toStrictEqual([]);
});

test('hides the link that the document already carries', () => {
  const ownLink = { address: 'https://example.com/two', title: 'Two' };
  const links = [
    { address: 'https://example.com/one', isInDocuments: true, title: 'One' },
    ownLink,
  ];
  expect(linksWithoutDocument({ ...personOf('grandfather'), links })).toStrictEqual([ownLink]);
  expect(linksWithoutDocument({ ...personOf('child'), links })).toStrictEqual(links);
});

test('writes the old text with its people', () => {
  const html = oldTextHtml(sampleDocument);
  expect(html).toContain('data-person="grandfather">Gil</a> &amp; line</span><span');
  expect(html).toContain('Second line</span> ');
  expect(html).toMatch(/<br><span [^>]*data-line="0" data-passage="1" /u);
});
