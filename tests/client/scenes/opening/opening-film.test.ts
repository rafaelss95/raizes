import { closedWindow, openedWindow, WindowName } from '#source/client/app/open-windows';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakePageLook } from '#tests/client/scenes/fakes/fake-page';
import { registerPageActions } from '#source/client/app/page-actions';
import { rememberViewer } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import {
  closeOpening,
  openingPersonId,
  showOpening,
  startOpening,
} from '#source/client/scenes/opening/opening-film';
import {
  ancestorCountText,
  openingTexts,
  treeBeginningText,
} from '#source/client/texts/opening-texts';
import { textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import {
  pageCanvas,
  pageElement,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { repeatedAncestors } from '#tests/support/repeated-ancestors';
import { sceneFamily } from '#tests/support/scene-family';

const enterView = vi.fn<() => void>();
const onClose = vi.fn<() => void>();
const switchView = vi.fn<(view: ViewId) => void>();

function openPage(options: FakePageLook = {}): void {
  showFakePage(options);
  registerPageActions({ enterView, switchView });
  startOpening();
  showOpening(onClose);
}

beforeEach(() => {
  setFamily(sceneFamily);
  setViewer(null);
  viewState.view = ViewId.CANOPY;
});

afterEach(async () => {
  closeOpening();
  await passTime(1000);
  vi.clearAllMocks();
});

test('tells the whole story and closes when the person enters', { timeout: 30_000 }, async () => {
  openPage();
  expect(openingPersonId()).toBe('child');
  expect(pageElement('opening-mark').hidden).toBe(false);
  await passTime(5000);
  expect(pageElement('opening-mark').hidden).toBe(true);
  expect(pageElement('opening-caption').textContent).toBe('Ana Clara');
  await passTime(15_000);
  expect(pageElement('opening-number').textContent).toBe('4');
  expect(pageElement('opening-number').classList.contains('lit')).toBe(true);
  expect(pageElement('opening-sentence').textContent).toBe(ancestorCountText(4, 'Ana Clara'));
  expect(pageElement('opening-end').classList.contains('ready')).toBe(true);
  expect(textsOn(pageCanvas('opening'))).toContain('Beto');
  pageElement('opening-enter').fire('click');
  await passTime(1000);
  expect(pageElement('opening').hidden).toBe(true);
  expect(openingPersonId()).toBeNull();
  expect(enterView).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test('takes the person to the tree from another view', async () => {
  viewState.view = ViewId.FAN;
  openPage();
  pageElement('opening-enter').fire('click');
  await passTime(1000);
  expect(switchView).toHaveBeenCalledWith(ViewId.CANOPY, true);
});

test('stops at the paths with the key and closes once', async () => {
  openPage();
  pressKey('Enter');
  pressKey('Escape');
  expect(pageElement('opening-end').classList.contains('ready')).toBe(true);
  await passTime(1000);
  expect(onClose).not.toHaveBeenCalled();
  pageElement('opening-enter').fire('click');
  pressKey('Escape');
  await passTime(1000);
  expect(onClose).toHaveBeenCalledOnce();
  pressKey('Escape');
  await passTime(1000);
  expect(onClose).toHaveBeenCalledOnce();
});

test('leaves the keys to the window above it', async () => {
  openPage();
  openedWindow(WindowName.EXPORT);
  pressKey('Escape');
  expect(pageElement('opening-end').classList.contains('ready')).toBe(false);
  closedWindow(WindowName.EXPORT);
  pressKey('Escape');
  expect(pageElement('opening-end').classList.contains('ready')).toBe(true);
  await passTime(1000);
});

test.each([300, 4000, 9000])('skips the film to its end after %i ms', async (time) => {
  openPage();
  await passTime(time);
  pageElement('opening-skip').fire('click');
  expect(pageElement('opening-mark').hidden).toBe(true);
  expect(pageElement('opening-end').classList.contains('ready')).toBe(true);
  await passTime(1000);
  expect(pageElement('opening').hidden).toBe(false);
  expect(pageElement('opening-number').textContent).toBe('4');
  expect(onClose).not.toHaveBeenCalled();
});

test('shows the end at once when the person prefers less motion', () => {
  openPage({ isMotionReduced: true });
  expect(pageElement('opening-number').textContent).toBe('4');
  expect(pageElement('opening').animate).not.toHaveBeenCalled();
  const { calls } = pageCanvas('opening');
  calls.length = 0;
  pageElement('opening').fire('resize');
  expect(calls.length).toBeGreaterThan(0);
  pageElement('opening-enter').fire('click');
  expect(pageElement('opening').hidden).toBe(true);
  expect(enterView).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});

test('shows the end of a tree of many generations', { timeout: 30_000 }, async () => {
  setFamily(repeatedAncestors(9));
  openPage({ width: 390 });
  await passTime(25_000);
  expect(pageElement('opening-end').classList.contains('ready')).toBe(true);
  const names = textsOn(pageCanvas('opening')).filter((text) => text === 'Ana');
  expect(names.length).toBeGreaterThan(0);
  closeOpening();
  await passTime(1000);
});

test('stays quiet when the closed page changes its size', () => {
  openPage({ isMotionReduced: true });
  closeOpening();
  expect(enterView).not.toHaveBeenCalled();
  const { calls } = pageCanvas('opening');
  calls.length = 0;
  pageElement('opening').fire('resize');
  expect(calls).toStrictEqual([]);
});

test('fits a long sentence on a phone', () => {
  showFakePage({ isMotionReduced: true, width: 390 });
  startOpening();
  pageElement('opening-sentence').scrollWidth = 780;
  rememberViewer('child');
  showOpening(onClose);
  expect(pageElement('opening-sentence').style.fontSize).toBe('17px');
  expect(pageElement('opening-sentence').style.whiteSpace).toBe('');
  expect(pageElement('opening-enter-title').textContent).toBe(openingTexts.enterOwn);
  expect(pageElement('opening-enter-hint').textContent).toBe(openingTexts.nearestOwn);
});

test('surrounds a person without known parents with light', async () => {
  setFamily({ ...sceneFamily, startPersonId: 'grandfather' });
  openPage();
  await passTime(12_000);
  expect(pageElement('opening-number').textContent).toBe('');
  const beginning = treeBeginningText(firstName('grandfather'));
  expect(pageElement('opening-enter-hint').textContent).toBe(beginning);
  expect(pageElement('opening-end').classList.contains('ready')).toBe(true);
});

test('stays open when it opens again while it closes', async () => {
  openPage();
  closeOpening();
  await passTime(100);
  showOpening(onClose);
  await passTime(1000);
  expect(pageElement('opening').hidden).toBe(false);
  expect(openingPersonId()).toBe('child');
  expect(onClose).not.toHaveBeenCalled();
});

test('keeps the mark when it opens again while the last mark fades', async () => {
  openPage();
  await passTime(3600);
  closeOpening();
  await passTime(100);
  showOpening(onClose);
  await passTime(1000);
  expect(pageElement('opening-mark').hidden).toBe(false);
});
