import { beforeEach, expect, test, vi } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import {
  documentListHtml,
  documentOwnerKinship,
  linksWithoutDocument,
  ownerAndYear,
  personDocumentsHtml,
} from '#source/client/scenes/documents/document-cards';
import { oldTextHtml, sourceHost } from '#source/client/scenes/documents/document-page';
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
  const mother = { ...sampleDocument, partnerId: 'stepmother', personId: 'grandmother' };
  expect(documentOwnerKinship(mother)).toBe('Sua avó');
});

test('joins two owners with the same kinship', () => {
  setViewer('child');
  const shared = { ...sampleDocument, partnerId: 'aunt', personId: 'aunt' };
  expect(documentOwnerKinship(shared)).toBe('Suas tias');
});

test('lists the documents', () => {
  const list = documentListHtml();
  expect(list).toContain(documentTexts.introduction);
  expect(list).toContain('data-document="book"');
  expect(list).not.toContain(documentTexts.clue);
  setFamily({ ...sceneFamily, documents: [{ ...sampleDocument, isClue: true }] });
  expect(documentListHtml()).toContain(documentTexts.clue);
});

test('shows the documents of a person', () => {
  expect(personDocumentsHtml('grandfather')).toContain(originalBookText('1900'));
  expect(personDocumentsHtml('child')).toBe('');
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
  expect(html).toContain('<br><span class="old-line" data-line="0" data-passage="1">');
});

test('reads the host of a source', () => {
  expect(sourceHost(sampleDocument.address)).toBe('www.familysearch.org');
  expect(sourceHost('nothing')).toBe('');
});
