import { beforeEach, expect, test, vi } from 'vitest';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { linkTags } from '#source/client/tree/link-tags';
import { familyWith } from '#tests/support/linked-family';

const branches = ['lago', 'bosque'];

function levelsIn(layout: CanopyLayout): ReadonlyMap<string, LinkLevel> {
  return new Map(linkTags(layout).map(({ look }) => [look.id, look.level]));
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  viewState.view = ViewId.CANOPY;
});

test('names the confidence only on the links without a document', () => {
  const proven = { proof: Proof.CERTIFICATE };
  setFamily(familyWith({ child: { ...proven, parentageProof: Proof.PROBABLE }, father: proven }));
  const levels = levelsIn(canopyLayout('child', Reach.DIRECT, branches));
  expect(levels.get('child')).toBe(LinkLevel.PROBABLE);
  expect(levels.has('father')).toBe(false);
});

test('names the level that the evidence gives', () => {
  const parentageProof = Proof.PROBABLE;
  const parentageEvidence = Evidence.COPY;
  setFamily(familyWith({ child: { parentageEvidence, parentageProof }, father: {} }));
  const levels = levelsIn(canopyLayout('child', Reach.DIRECT, branches));
  expect(levels.get('child')).toBe(LinkLevel.VERY_PROBABLE);
});

test('names the weakest level when the parents have different ones', () => {
  const strongerParent = { evidence: Evidence.MATCH, id: 'mother' };
  const parents = { parentageEvidence: Evidence.PAPERS, parentageProof: Proof.PROBABLE };
  setFamily(familyWith({ child: { ...parents, strongerParent }, father: {} }));
  const levels = levelsIn(canopyLayout('child', Reach.DIRECT, branches));
  expect(levels.get('child')).toBe(LinkLevel.PROBABLE);
});

test('leaves the tree clean when every link has a document', () => {
  const proven = { proof: Proof.CERTIFICATE };
  setFamily(familyWith({ child: proven, father: proven }));
  expect(linkTags(canopyLayout('child', Reach.DIRECT, branches))).toStrictEqual([]);
});
