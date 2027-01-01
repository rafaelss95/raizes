import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { pathBetween } from '#source/client/family/kinship-path';
import { resultHtml } from '#source/client/kinship-dialog/kinship-html';
import { kinshipPath } from '#source/client/kinship-dialog/kinship-path';
import { plainHtml } from '#source/client/page/plain-html';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';
import { kinshipDialogCopy } from '#source/client/texts/kinship-dialog-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';
import { cousinsWith } from '#tests/support/shared-ancestors';

const LINK_COUNT = 4;
const WEAK_LINE_PATTERN = /class="path-line weak"/gu;
const WIDTH_IN_PIXELS = 320;

beforeEach(() => {
  setViewer(null);
  viewState.rootId = 'child';
});

function windowOf(firstId: string, secondId: string): string {
  const path = kinshipPath(pathBetween(firstId, secondId), WIDTH_IN_PIXELS);
  return resultHtml(firstId, secondId, path);
}

test('tells why a couple is of relatives, with the probable links and their reason', () => {
  const proven = { parentageProof: Proof.CERTIFICATE };
  const links = { father: proven, 'first-brother': proven, mother: proven };
  setFamily(cousinsWith({ ...links, 'second-brother': { parentageProof: Proof.PROBABLE } }));
  const html = windowOf('father', 'mother');
  expect(plainHtml(html)).toMatch(
    /Provavelmente (?:são|eram) primos: os dois (?:são|eram) netos de/u,
  );
  expect(html).toContain(kinCoupleTexts.coupleOfCousins);
  expect(html).not.toContain('return-kinship');
  expect(html.match(WEAK_LINE_PATTERN)).toHaveLength(1);
  expect(html).toContain(kinshipDialogCopy.weakCount(1, LINK_COUNT));
  expect(html).toContain('data-go-to="second-brother"');
});

test('tells how a parent is known, without a list of probable links', () => {
  setFamily(cousinsWith({ father: { parentageProof: Proof.PROBABLE } }));
  const html = windowOf('father', 'first-brother');
  expect(html).toContain(confidenceTexts.why);
  expect(html).not.toContain(kinshipDialogCopy.dashedLine);
  expect(html).toContain(kinshipDialogCopy.withoutDocument);
});

test('shows the documents that cite both', () => {
  const people = ['father', 'child'];
  setFamily({ ...sceneFamily, documents: [{ ...sampleDocument, people }] });
  expect(windowOf('child', 'father')).toContain(`data-document="${sampleDocument.id}"`);
  setFamily({ ...sceneFamily, documents: [{ ...sampleDocument, people: ['child'] }] });
  expect(windowOf('child', 'father')).not.toContain(`data-document="${sampleDocument.id}"`);
});

test('quotes the license of the Church only from a record of the couple', () => {
  const sentence = 'Os noivos eram primos e tiveram licença da Igreja para casar.';
  const record = { ...sampleDocument, modernText: `Casaram em Porto. ${sentence} Fim.` };
  const couple = { ...record, ownerIds: ['father', 'mother'] };
  setFamily({ ...cousinsWith({}), documents: [couple] });
  expect(plainHtml(windowOf('father', 'mother'))).toContain(sentence);
  setFamily({ ...cousinsWith({}), documents: [{ ...couple, ownerIds: ['father'] }] });
  expect(plainHtml(windowOf('father', 'mother'))).not.toContain(sentence);
});
