import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import type { UnionMark } from '#source/client/tree/couples';
import { setFamily } from '#source/client/family/family-store';
import { nameWithSurname } from '#source/client/family/names';
import { UnionKind } from '#source/client/family/union-kind';
import { treeCopy } from '#source/client/texts/tree-texts';
import { UnionSign } from '#source/client/tree/couple-signs';
import { Nearness } from '#source/client/tree/scene-part';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';
import { familyOfCousins } from '#tests/support/shared-ancestors';

const mark: UnionMark = {
  firstId: 'father',
  isBetweenCards: true,
  isMini: false,
  key: 'father+mother+0',
  kind: UnionKind.MARRIED,
  level: 1,
  secondId: 'mother',
  ...placeAt(0, 0),
};

function signOf(changes: Partial<UnionMark> = {}): HTMLElement {
  const { unmount } = render(<UnionSign mark={{ ...mark, ...changes }} nearness={Nearness.NEAR} />);
  const sign = screen.getByRole('button');
  unmount();
  return sign;
}

function nameOf(kind: UnionKind): string {
  return treeCopy.unionLabels[kind](nameWithSurname('father'), nameWithSurname('mother'));
}

function showGuest({ isMotherDeceased }: GuestFamily): void {
  const family = familyWith({
    father: { isDeceased: true },
    mother: { isDeceased: isMotherDeceased },
  });
  setFamily({ ...family, isGuest: true });
}

beforeEach(() => setFamily(sampleFamily));

test.each(Object.values(UnionKind))('names the couple that is %s', (kind) => {
  expect(signOf({ kind })).toHaveAttribute('aria-label', nameOf(kind));
  expect(signOf({ kind })).toHaveAttribute('title', nameOf(kind));
});

test('gives the separated the rings of the married, with a word', () => {
  const separated = signOf({ kind: UnionKind.SEPARATED });
  const married = signOf();
  expect(separated).toHaveTextContent(treeCopy.separatedSign);
  expect(married).not.toHaveTextContent(treeCopy.separatedSign);
  expect(separated.firstElementChild?.innerHTML).toBe(married.firstElementChild?.innerHTML);
});

test('tells a guest only that two people are a couple while one of them lives', () => {
  const discreet = treeCopy.unionForGuest(nameWithSurname('father'), nameWithSurname('mother'));
  showGuest({ isMotherDeceased: false });
  expect(signOf()).toHaveAttribute('aria-label', discreet);
  expect(signOf()).toHaveAttribute('title', discreet);
  showGuest({ isMotherDeceased: true });
  expect(signOf()).toHaveAttribute('aria-label', nameOf(UnionKind.MARRIED));
});

test('says that the two of a couple are relatives', () => {
  setFamily(familyOfCousins());
  expect(signOf().getAttribute('aria-label')).toContain('parentes)');
});

type GuestFamily = { isMotherDeceased: boolean };
