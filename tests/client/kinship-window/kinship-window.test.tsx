import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  registerWindow,
  showWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { copiedKinship, kinshipSentence } from '#source/client/kinship-window/kinship-sentence';
import { startKinship } from '#source/client/kinship-window/kinship-window';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { answered, settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';
import { cousinsWith } from '#tests/support/shared-ancestors';

const LINK_COUNT = 4;
const NARROW_IN_PIXELS = 300;
const WAY_LENGTH = 3;
const WIDTH_IN_PIXELS = 400;
const copyText = vi.fn<(text: string) => Promise<void>>();
const openDocument = vi.fn<(id: string) => void>();
const openPeople = vi.fn<(value?: string) => void>();
const openPerson = vi.fn<(id: string) => void>();
const returnToPeople = vi.fn<() => void>();
const showNotice = vi.fn<(text: string) => void>();

function cardAt(index: number): HTMLElement {
  return screen.getAllByTestId('choice-card').at(index) ?? document.body;
}

function listedNames(): ReadonlyArray<string | null> {
  return screen
    .queryAllByTestId('pick-list-option')
    .map(({ firstElementChild }) => firstElementChild?.firstChild?.textContent ?? null);
}

async function openKinship(id: string | null = null): Promise<void> {
  await settled(() => pageAction('openKinship')(id));
}

async function openPair(family: Family, pair: string): Promise<HTMLElement> {
  setFamily(family);
  await settled(() => pageAction('openKinshipPair')(pair));
  return screen.getByTestId('result');
}

async function pick(id: string): Promise<void> {
  const { name } = personOf(id);
  const option = screen
    .getAllByTestId('pick-list-option')
    .find(({ textContent }) => textContent.startsWith(name));
  await settled(() => option?.click());
}

function showWidth(width: number): void {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width);
}

async function press(element: HTMLElement): Promise<void> {
  await settled(() => element.click());
}

beforeEach(async () => {
  vi.clearAllMocks();
  showWidth(WIDTH_IN_PIXELS);
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  showScreenPage();
  showAddress('/');
  setFamily(sampleFamily);
  setViewer(null);
  Object.assign(viewState, { rootId: 'child', selectedId: null, view: ViewId.CANOPY });
  await settled(startKinship);
  registerPageActions({ openDocument, openPeople, openPerson, returnToPeople, showNotice });
});

afterEach(() => settled(() => closeWindow(WindowName.KINSHIP)));

test('asks for the second person and draws the way between them', async () => {
  await openKinship();
  expect(screen.getByText(kinshipWindowCopy.choosePerson)).toBeVisible();
  expect(listedNames()).not.toContain(personOf('child').name);
  await pick('grandfather');
  expect(screen.getByTestId('sentence')).toHaveTextContent(
    `${kinshipSentence('child', 'grandfather')}.`,
  );
  expect(screen.getByTestId('aside')).toHaveTextContent(kinshipSentence('grandfather', 'child'));
  expect(screen.getAllByTestId('path-person')).toHaveLength(WAY_LENGTH);
  expect(screen.getAllByTestId('path-line')).toHaveLength(WAY_LENGTH - 1);
  expect(openWindows().get(WindowName.KINSHIP)).toBe('child,grandfather');
});

test('starts with who is selected, or with the person of the family view', async () => {
  viewState.selectedId = 'aunt';
  await openKinship();
  expect(openWindows().get(WindowName.KINSHIP)).toBe('child,aunt');
  Object.assign(viewState, { focusedId: 'father', selectedId: null, view: ViewId.FAMILY });
  await openKinship();
  expect(openWindows().get(WindowName.KINSHIP)).toBe('child,father');
  await openKinship('grandfather');
  expect(openWindows().get(WindowName.KINSHIP)).toBe('child,grandfather');
});

test('opens at the address without a pair', async () => {
  await settled(() => showWindow(WindowName.KINSHIP, ''));
  expect(openWindows().get(WindowName.KINSHIP)).toBe('child');
});

test('lists the people that match while the visitor types', async () => {
  await openKinship();
  const field = screen.getByRole('searchbox', { name: kinshipWindowCopy.search });
  await settled(() => {
    fireEvent.change(field, { target: { value: 'gil' } });
  });
  expect(listedNames()).toStrictEqual([personOf('grandfather').name]);
  await settled(() => {
    fireEvent.change(field, { target: { value: 'zzz' } });
  });
  expect(screen.getByText(kinshipWindowCopy.nobodyFound)).toBeVisible();
});

test('changes one side and keeps the other', async () => {
  await openKinship('aunt');
  const first = cardAt(0).textContent;
  const second = cardAt(1).textContent;
  await press(cardAt(0));
  expect(cardAt(0)).toHaveAttribute('aria-expanded', 'true');
  expect(screen.queryByTestId('result')).toBeNull();
  await press(cardAt(0));
  expect(listedNames()).toHaveLength(0);
  await press(cardAt(1));
  const chosen = screen.getByRole('button', { current: true });
  expect(chosen).toHaveTextContent(personOf('aunt').name);
  await pick('half');
  expect(cardAt(0)).toHaveTextContent(first);
  expect(cardAt(1)).not.toHaveTextContent(second);
  expect(cardAt(1)).toHaveFocus();
});

test('copies the sentence, or says that it cannot', async () => {
  await openKinship('aunt');
  const button = screen.getByRole('button', { name: kinshipWindowCopy.copyText });
  copyText.mockResolvedValueOnce();
  await answered(() => button.click());
  expect(copyText).toHaveBeenCalledExactlyOnceWith(copiedKinship('child', 'aunt'));
  expect(showNotice).toHaveBeenLastCalledWith(kinshipWindowCopy.copied);
  copyText.mockRejectedValueOnce(new TypeError('The browser refused the copy.'));
  await answered(() => button.click());
  expect(showNotice).toHaveBeenLastCalledWith(kinshipWindowCopy.copyFailure);
});

test('leaves for a person of the way', async () => {
  await openKinship('grandfather');
  const father = screen.getByTitle(personOf('father').name);
  expect(father).toHaveAttribute('data-menu-person', 'father');
  await press(father);
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('father');
  expect(openWindows().has(WindowName.KINSHIP)).toBe(false);
});

test('draws the way again when the window changes its size', async () => {
  await openKinship('grandfather');
  const before = screen.getByTestId('path-drawing').firstElementChild?.getAttribute('viewBox');
  showWidth(NARROW_IN_PIXELS);
  await settled(() => {
    dispatchEvent(new Event('resize'));
  });
  const after = screen.getByTestId('path-drawing').firstElementChild?.getAttribute('viewBox');
  expect(after).not.toBe(before);
});

test('takes the place of the people and goes back to the same list', async () => {
  registerWindow(WindowName.PEOPLE, {
    close: () => closedWindow(WindowName.PEOPLE),
    open: returnToPeople,
  });
  openedWindow(WindowName.PEOPLE, 'lago');
  await openKinship();
  expect([...openWindows().keys()]).toStrictEqual([WindowName.KINSHIP]);
  await press(screen.getByRole('button', { name: pageCopy.kinshipBack }));
  expect(returnToPeople).toHaveBeenCalledOnce();
  expect(openPeople).not.toHaveBeenCalled();
});

test('goes back to everyone when it was opened elsewhere', async () => {
  await openKinship('aunt');
  await press(screen.getByRole('button', { name: pageCopy.kinshipBack }));
  expect(openPeople).toHaveBeenCalledOnce();
  expect(returnToPeople).not.toHaveBeenCalled();
});

test('tells why a couple is of relatives, with the probable links and their reason', async () => {
  const proven = { parentageProof: Proof.CERTIFICATE };
  const links = { father: proven, 'first-brother': proven, mother: proven };
  const family = cousinsWith({ ...links, 'second-brother': { parentageProof: Proof.PROBABLE } });
  const result = await openPair(family, 'father,mother');
  expect(screen.getByTestId('kin-box')).toHaveTextContent(kinCoupleTexts.coupleOfCousins);
  expect(result).toHaveTextContent(/Provavelmente os dois (?:são|eram) netos d/u);
  expect(screen.queryByTestId('aside')).toBeNull();
  const dashedLines = screen
    .getAllByTestId('path-line')
    .filter((line) => Object.hasOwn(line.dataset, 'dashed'));
  expect(dashedLines).toHaveLength(1);
  expect(result).toHaveTextContent(kinshipWindowCopy.weakCount(1, LINK_COUNT));
  await press(screen.getByTestId('noted-chip'));
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('second-brother');
});

test('tells how a parent is known, without a list of probable links', async () => {
  const family = cousinsWith({ father: { parentageProof: Proof.PROBABLE } });
  const result = await openPair(family, 'father,first-brother');
  expect(result).toHaveTextContent(confidenceTexts.why);
  expect(result).not.toHaveTextContent(kinshipWindowCopy.dashedLine);
  expect(result).toHaveTextContent(kinshipWindowCopy.withoutDocument);
});

test('shows the documents that cite both', async () => {
  const people = ['father', 'child'];
  const family = { ...sceneFamily, documents: [{ ...sampleDocument, people }] };
  const result = await openPair(family, 'child,father');
  await press(within(result).getByRole('button', { name: new RegExp(sampleDocument.title, 'u') }));
  expect(openDocument).toHaveBeenCalledExactlyOnceWith(sampleDocument.id);
  const documents = [{ ...sampleDocument, people: ['child'] }];
  await settled(() => setFamily({ ...sceneFamily, documents }));
  await settled(() => pageAction('openKinshipPair')('father,child'));
  expect(screen.getByTestId('result')).toHaveTextContent(kinshipWindowCopy.withoutDocument);
});

test('quotes the license of the Church only from a record of the couple', async () => {
  const sentence = 'Os noivos eram primos e tiveram licença da Igreja para casar.';
  const record = { ...sampleDocument, modernText: `Casaram em Porto. ${sentence} Fim.` };
  const couple = { ...record, ownerIds: ['father', 'mother'] };
  await openPair({ ...cousinsWith({}), documents: [couple] }, 'father,mother');
  expect(screen.getByTestId('kin-box')).toHaveTextContent(sentence);
  await press(screen.getByRole('button', { name: kinCoupleTexts.seeRecord }));
  expect(openDocument).toHaveBeenCalledExactlyOnceWith(sampleDocument.id);
  const documents = [{ ...couple, ownerIds: ['father'] }];
  await openPair({ ...cousinsWith({}), documents }, 'mother,father');
  expect(screen.getByTestId('kin-box')).not.toHaveTextContent(sentence);
});
