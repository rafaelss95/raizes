import { beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';
import { GapStatus, toConfirmTexts } from '#source/client/texts/to-confirm-texts';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { buttonsNamed } from '#tests/client/windows/served-screen';
import { familyWith } from '#tests/support/linked-family';
import { agedPerson, recordedDocument, recordedFamily } from '#tests/support/recorded-family';

const old = recordedDocument('old', { cited: [agedPerson({ age: '70 anos' })] });
const young = recordedDocument('young');
const { heading, statuses } = toConfirmTexts;

function showWith(documents: ReadonlyArray<FamilyDocument>, isGuest = false): void {
  setFamily({ ...recordedFamily(documents), isGuest });
  showSheet('aunt');
}

beforeEach(() => {
  viewState.rootId = 'aunt';
});

test('opens side by side the two papers that disagree', () => {
  const openCompare = vi.fn<(value?: string) => void>();
  registerPageActions({ openCompare });
  showWith([young, old]);
  expect(lineWith(disagreementTexts.heading)).toContain('70 anos em 18/11/1927');
  const [compare] = buttonsNamed(/comparar os papéis$/u);
  compare?.click();
  expect(openCompare).toHaveBeenCalledExactlyOnceWith('young,old');
});

test('tells nothing of a locked paper', () => {
  showWith([young, { ...old, access: DocumentAccess.LOCKED }]);
  expect(lineWith(disagreementTexts.heading)).toBeUndefined();
});

test('has no line when the papers agree', () => {
  showWith([young, recordedDocument('same')]);
  expect(lineWith(disagreementTexts.heading)).toBeUndefined();
});

test('tells at the side of each item what it lacks', () => {
  setFamily(familyWith({}));
  showSheet('grandfather');
  const unproven = statuses[GapStatus.UNPROVEN];
  const items = [
    `Data do casamento ${statuses[GapStatus.MISSING]}`,
    `Nascimento ${unproven}`,
    `Óbito ${unproven}`,
  ];
  expect(lineWith(heading)).toBe(`${heading}|${items.join('')}`);
});

test('tells a guest nothing of who is alive', () => {
  showWith([young], true);
  expect(lineWith(heading)).toBeUndefined();
  showWith([young]);
  expect(lineWith(heading)).toBeDefined();
});
