import { beforeEach, expect, test, vi } from 'vitest';
import type { WholePage, WholePageLook } from '#tests/client/app/fakes/whole-page';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import {
  closedWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { messageState } from '#source/client/controls/message-state';
import { setFamily } from '#source/client/family/family-store';
import { pathBetween } from '#source/client/family/kinship-path';
import { peopleToPick, resultHtml, slotHtml } from '#source/client/kinship-window/kinship-html';
import { Slot } from '#source/client/kinship-window/kinship-pair';
import { kinshipPath } from '#source/client/kinship-window/kinship-path';
import { copiedKinship, kinshipSentence } from '#source/client/kinship-window/kinship-sentence';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  fireOnWindow,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { closingPresses } from '#tests/client/controls/fakes/window-presses';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { listHtml } from '#tests/support/list-html';
import { sampleFamily } from '#tests/support/sample-family';

const WAY_LENGTH = 3;
const WIDTH_IN_PIXELS = 320;

function chosenPeople(): ReadonlyArray<string> {
  return controlsLike({
    inside: { data: { choose: anyValue }, inside: 'kinship-body' },
    tag: 'b',
  }).map(({ textContent }) => textContent);
}

function listedPeople(): ReadonlyArray<string | undefined> {
  return controlsLike({ data: { person: anyValue }, inside: 'kinship-body' }).map(
    ({ dataset }) => dataset.person,
  );
}

function openKinship(look: WholePageLook = {}): WholePage {
  const page = openWholePage(look);
  pageAction('openKinship')(null);
  return page;
}

function press(look: ElementLook): void {
  controlLike({ ...look, inside: 'kinship-body' }).fire('click');
}

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('says how one person relates to the other', () => {
  const sentence = kinshipSentence('child', 'grandfather');
  expect(sentence).toContain('net');
  expect(kinshipSentence('grandfather', 'child')).toContain('avô');
  expect(copiedKinship('child', 'grandfather')).toContain(sentence);
});

test('speaks to the viewer', () => {
  setViewer('child');
  expect(kinshipSentence('child', 'grandfather')).toMatch(/^Você/u);
});

test('draws the way up to a grandparent in one stroke for each generation', () => {
  const path = kinshipPath(pathBetween('child', 'grandfather'), WIDTH_IN_PIXELS);
  expect(path.points.map(({ step }) => step.id)).toStrictEqual(['child', 'father', 'grandfather']);
  expect(path.strokes.map(({ isReversed }) => isReversed)).toStrictEqual([true, true]);
  const heights = path.points.map((point) => point.y);
  expect(heights).toStrictEqual(heights.toSorted((one, other) => other - one));
});

test('keeps every figure inside the width', () => {
  const path = kinshipPath(pathBetween('half', 'companion'), WIDTH_IN_PIXELS);
  for (const point of path.points) {
    expect(point.x).toBeGreaterThan(0);
    expect(point.x).toBeLessThan(WIDTH_IN_PIXELS);
  }
});

test('starts the result with the person of the first card', () => {
  const path = kinshipPath(pathBetween('child', 'aunt'), WIDTH_IN_PIXELS);
  const html = resultHtml('child', 'aunt', path);
  expect(html).toContain(`data-part="sentence">${kinshipSentence('child', 'aunt')}.`);
  expect(html).toContain(kinshipSentence('aunt', 'child'));
});

test('lists the people that match, except the other side', () => {
  const html = listHtml(peopleToPick('lago', 'father', 'child'));
  expect(html).toContain('data-person="child" aria-current="true"');
  expect(html).not.toContain('data-person="father"');
  expect(listHtml(peopleToPick('zzz', null, null))).toContain(kinshipWindowCopy.nobodyFound);
});

test('invites to choose when the side is empty', () => {
  expect(slotHtml(Slot.SECOND, null, true)).toContain(kinshipWindowCopy.choosePerson);
  expect(slotHtml(Slot.FIRST, 'child', false)).toContain('aria-expanded="false"');
});

test('asks for the second person and draws the way between them', () => {
  openKinship();
  expect(listedPeople()).not.toContain('child');
  press({ data: { person: 'grandfather' } });
  expect(controlLike({ inside: 'kinship-body', part: 'sentence' }).textContent).toBe(
    `${kinshipSentence('child', 'grandfather')}.`,
  );
  expect(controlsLike({ data: { goToPerson: anyValue }, inside: 'kinship-body' })).toHaveLength(
    WAY_LENGTH,
  );
  for (const line of controlsLike({
    data: { step: anyValue },
    inside: 'kinship-body',
    tag: 'path',
  })) {
    expect(line.getAttribute('pathLength')).toBe('1');
  }
});

test('draws the result without motion for who prefers less of it', () => {
  openKinship({ isMotionReduced: true, search: '?person=aunt' });
  expect(controlLike({ inside: 'kinship-body', part: 'sentence' }).animate).not.toHaveBeenCalled();
});

test('filters the list while the visitor types', () => {
  openKinship();
  Object.assign(controlOf('kinship-search'), { value: 'gil' });
  controlOf('kinship-search').fire('input');
  expect(listedPeople()).toStrictEqual(['grandfather']);
});

test('changes one side and keeps the other', () => {
  openKinship({ search: '?view=family&person=aunt' });
  const [first, second] = chosenPeople();
  press({ data: { choose: Slot.FIRST } });
  press({ data: { choose: Slot.FIRST } });
  expect(listedPeople()).toHaveLength(0);
  press({ data: { choose: Slot.SECOND } });
  press({ data: { person: 'half' } });
  const [sameFirst, otherSecond] = chosenPeople();
  expect(sameFirst).toBe(first);
  expect(otherSecond).not.toBe(second);
});

test('copies the sentence, or says that it cannot', async () => {
  const { copyText } = openKinship({ search: '?person=aunt' });
  press({ data: { element: 'copy-kinship' } });
  await vi.advanceTimersByTimeAsync(1);
  expect(copyText).toHaveBeenCalledExactlyOnceWith(copiedKinship('child', 'aunt'));
  expect(messageState.current().notice.text).toBe(kinshipWindowCopy.copied);
  copyText.mockRejectedValueOnce(new TypeError('The browser refused the copy.'));
  press({ data: { element: 'copy-kinship' } });
  await vi.advanceTimersByTimeAsync(1);
  expect(messageState.current().notice.text).toBe(kinshipWindowCopy.copyFailure);
});

test('opens a person of the way', () => {
  openKinship({ search: '?person=grandfather' });
  press({ data: { goToPerson: 'father' } });
  expect(controlOf('kinship-modal').hidden).toBe(true);
  expect(viewState.selectedId).toBe('father');
});

test('draws the way again when the window changes its size', () => {
  openKinship({ search: '?person=grandfather' });
  const before = controlLike({ inside: 'kinship-body', part: 'result' });
  fireOnWindow('resize');
  expect(controlLike({ inside: 'kinship-body', part: 'result' })).not.toBe(before);
});

test('closes with its button, outside the content and with Escape', () => {
  openKinship();
  const windowElement = controlOf('kinship-modal');
  controlOf('kinship-body').click();
  pressPageKey('Enter');
  expect(windowElement.hidden).toBe(false);
  expect(closingPresses('kinship-modal')).toStrictEqual([true, true, true]);
});

test('keeps the focus inside the windowElement until it closes', () => {
  openWholePage();
  const opener = controlOf('filters-button');
  opener.focus();
  pageAction('openKinship')(null);
  expect(FakeElement.focused).toBe(controlOf('kinship-modal'));
  press({ data: { person: 'grandfather' } });
  expect(FakeElement.focused?.dataset.choose).toBe(Slot.SECOND);
  press({ data: { choose: Slot.FIRST } });
  expect(FakeElement.focused?.dataset.choose).toBe(Slot.FIRST);
  expect(FakeElement.focused?.getAttribute('aria-expanded')).toBe('true');
  pressPageKey('Escape');
  expect(FakeElement.focused).toBe(opener);
});

test('takes the place of the people and goes back to the same list', () => {
  const returnToPeople = vi.fn<() => void>();
  openWholePage();
  registerWindow(WindowName.PEOPLE, {
    close: () => closedWindow(WindowName.PEOPLE),
    open: returnToPeople,
  });
  registerPageActions({ returnToPeople });
  openedWindow(WindowName.PEOPLE, 'lago');
  pageAction('openKinship')(null);
  expect(openWindows().has(WindowName.PEOPLE)).toBe(false);
  expect(controlOf('kinship-modal').hidden).toBe(false);
  expect(controlOf('kinship-modal').classList.contains('in-place')).toBe(true);
  vi.runOnlyPendingTimers();
  controlOf('kinship-back').click();
  expect(returnToPeople).toHaveBeenCalledOnce();
});

test('goes back to everyone when it was opened elsewhere', () => {
  const openPeople = vi.fn<(value?: string) => void>();
  openKinship({ search: '?person=aunt' });
  registerPageActions({ openPeople });
  controlOf('kinship-back').click();
  expect(openPeople).toHaveBeenCalledOnce();
});
