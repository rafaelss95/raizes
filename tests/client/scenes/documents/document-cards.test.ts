import { beforeEach, expect, test, vi } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { personOf, setFamily } from '#source/client/family/family-store';
import {
  documentCardHtml,
  documentsOf,
  documentOwnerKinship,
  linksWithoutDocument,
  ownerAndYear,
  personDocumentHtml,
} from '#source/client/scenes/documents/document-cards';
import { oldTextHtml } from '#source/client/scenes/documents/document-page';
import { documentTexts, originalBookText, parentsText } from '#source/client/texts/documents-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

beforeEach(() => {
  vi.stubGlobal('location', new URL('https://example.com/'));
  setFamily(sceneFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('names the owners of a document', () => {
  expect(documentOwnerKinship(sampleDocument)).toBe('Avós de Ana Clara');
  viewState.rootId = 'father';
  expect(documentOwnerKinship(sampleDocument)).toBe(parentsText('Beto'));
  setViewer('father');
  expect(documentOwnerKinship(sampleDocument)).toBe(parentsText(null));
  viewState.rootId = 'grandfather';
  expect(ownerAndYear(sampleDocument)).toBe('1900');
});

test('speaks to the viewer about the owner', () => {
  setViewer('child');
  expect(documentOwnerKinship(sampleDocument)).toBe('Seus avós');
  const mother = { ...sampleDocument, ownerIds: ['grandmother', 'stepmother'] };
  expect(documentOwnerKinship(mother)).toBe('Sua avó');
});

test('joins two owners with the same kinship', () => {
  setViewer('child');
  const shared = { ...sampleDocument, ownerIds: ['aunt', 'aunt'] };
  expect(documentOwnerKinship(shared)).toBe('Suas tias');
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

test('gives no kinship with someone who is not in the family', () => {
  expect(ownerAndYear({ ...sampleDocument, ownerIds: [] })).toBe('1900');
  expect(ownerAndYear({ ...sampleDocument, ownerIds: ['grandfather', 'nobody'] })).toBe(
    'Avô de Ana Clara, 1900',
  );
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
