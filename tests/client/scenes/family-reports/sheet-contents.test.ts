import { beforeEach, expect, test } from 'vitest';
import type { Family, FamilyDocument } from '#source/client/family/family-types';
import type { SheetContents } from '#source/client/scenes/family-reports/sheet-contents';
import { coupleIn } from '#source/client/family/couples';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { sheetContents } from '#source/client/scenes/family-reports/sheet-contents';
import { otherUnionsText } from '#source/client/texts/family-reports-texts';
import { familyWithPerson, sampleDocument, sceneFamily } from '#tests/support/scene-family';

const ELDERS = 'grandfather,grandmother';

function contentsOf(value: string): SheetContents {
  const couple = coupleIn(value);
  if (couple == null) {
    throw new TypeError('The couple is not in the family.');
  }
  return sheetContents(couple);
}

function withDocument(changes: Partial<FamilyDocument>): Family {
  return { ...sceneFamily, documents: [{ ...sampleDocument, ...changes }] };
}

beforeEach(() => setFamily(sceneFamily));

test('holds the two people, their parents, the union, and the children', () => {
  const { children, people, union } = contentsOf('father,mother');
  const [father] = people.map(({ facts, parents }) => ({
    facts: Object.values(facts).join(' '),
    parents: parents?.value,
  }));
  expect(father?.parents).toBe(ELDERS);
  expect(father?.facts).toContain('Gil Lago Filho; Helena Serra Lago');
  expect(father?.facts).toContain('Dora Vale');
  expect(union).not.toBeNull();
  expect(children.map(({ id }) => id)).toStrictEqual(['child']);
});

test('marks a probable child', () => {
  setFamily(familyWithPerson('father', { proof: Proof.PROBABLE }));
  expect(contentsOf(ELDERS).children).toMatchObject([
    { id: 'father', weakLevel: LinkLevel.PROBABLE },
  ]);
});

test('tells where each document came from', () => {
  const [document] = contentsOf(ELDERS).documents;
  expect(document?.sourceLines.join(' ')).toContain('Sample shelf');
});

test('shows a reserved document closed, with no title and no source', () => {
  setFamily(withDocument({ access: DocumentAccess.LOCKED }));
  const [document] = contentsOf(ELDERS).documents;
  expect(document).toMatchObject({ isLocked: true, sourceLines: [] });
  expect(document?.title).not.toContain('Sample book');
});

test('leaves the clues out', () => {
  setFamily(withDocument({ isClue: true }));
  expect(contentsOf(ELDERS).documents).toStrictEqual([]);
});

test('gives a guest no union of who is alive', () => {
  setFamily({ ...sceneFamily, isGuest: true });
  expect(contentsOf('father,stepmother').union).toBeNull();
});

test('writes the other unions as one sentence', () => {
  const union = {
    isProbable: false,
    isWedding: true,
    otherChildren: [],
    partnerId: null,
    year: '1831',
  };
  const unions = [
    { ...union, name: 'Dora Vale' },
    { ...union, name: 'Eva Vale' },
  ];
  expect(otherUnionsText(unions)).toBe('Com Dora Vale, 1831; com Eva Vale, 1831');
});
