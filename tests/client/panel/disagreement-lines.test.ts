import { afterEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { startDisagreementLines } from '#source/client/panel/disagreement-lines';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';
import { agedPerson, recordedDocument, recordedFamily } from '#tests/support/recorded-family';

const young = recordedDocument('young');
const old = recordedDocument('old', { cited: [agedPerson({ age: '70 anos' })] });

afterEach(() => {
  vi.unstubAllGlobals();
  viewState.selectedId = null;
});

function linesWith(documents: ReadonlyArray<FamilyDocument>): string {
  setFamily(recordedFamily(documents));
  const place = { hidden: true, innerHTML: '' };
  vi.stubGlobal('HTMLElement', Object);
  vi.stubGlobal('CSS', { escape: String });
  vi.stubGlobal('document', { querySelector: () => place });
  startDisagreementLines();
  viewState.selectedId = 'aunt';
  pageAction('showDisagreements')('aunt');
  expect(place.hidden).toBe(place.innerHTML.length === 0);
  return place.innerHTML;
}

test('offers the two papers that disagree', () => {
  const lines = linesWith([young, old]);
  expect(lines).toContain(disagreementTexts.heading);
  expect(lines).toContain('young,old');
  expect(lines).toContain('70 anos em 18/11/1927');
});

test('tells nothing of a locked paper', () => {
  expect(linesWith([young, { ...old, access: DocumentAccess.LOCKED }])).toBe('');
});

test('has no line when the papers agree', () => {
  expect(linesWith([young, recordedDocument('same')])).toBe('');
});
