import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { linkTagsHtml } from '#source/client/tree/link-tags';
import { familyWith } from '#tests/support/linked-family';

const branches = ['lago', 'bosque'];

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  viewState.view = ViewId.CANOPY;
});

test('names the confidence only on the links without a document', () => {
  const proven = { proof: Proof.CERTIFICATE };
  setFamily(familyWith({ child: { ...proven, parentageProof: Proof.PROBABLE }, father: proven }));
  const html = linkTagsHtml(canopyLayout('child', Reach.DIRECT, branches));
  expect(html).toContain('data-link-tag="child"');
  expect(html).toContain(confidenceTexts.levels[LinkLevel.PROBABLE]);
  expect(html).not.toContain('data-link-tag="father"');
});

test('names the level that the evidence gives', () => {
  const parentageProof = Proof.PROBABLE;
  const parentageEvidence = Evidence.COPY;
  setFamily(familyWith({ child: { parentageEvidence, parentageProof }, father: {} }));
  const html = linkTagsHtml(canopyLayout('child', Reach.DIRECT, branches));
  expect(html).toContain('data-level="very-probable"');
});

test('names the weakest level when the parents have different ones', () => {
  const strongerParent = { evidence: Evidence.MATCH, id: 'mother' };
  const parents = { parentageEvidence: Evidence.PAPERS, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...parents, strongerParent }, father: {} }));
  const html = linkTagsHtml(canopyLayout('child', Reach.DIRECT, branches));
  expect(html).toContain('data-level="probable" data-link-tag="child"');
});

test('leaves the tree clean when every link has a document', () => {
  const proven = { proof: Proof.CERTIFICATE };
  setFamily(familyWith({ child: proven, father: proven }));
  expect(linkTagsHtml(canopyLayout('child', Reach.DIRECT, branches))).toBe('');
});
