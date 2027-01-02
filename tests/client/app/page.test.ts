import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { currentViewerId } from '#source/client/app/viewer';
import { LifeState, anyTrait, TraitKind } from '#source/client/family/person-traits';
import { openingPersonId } from '#source/client/scenes/opening/opening-film';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue, holderLike } from '#tests/client/scenes/fakes/element-look';
import { sceneFamily } from '#tests/support/scene-family';

const ENTRY_COUNT = 4;
const FRAME_IN_MILLISECONDS = 16;
const OPENING_END_IN_MILLISECONDS = 2000;
const PUBLISHED_HOST = 'tree.example.test';
const newVisitor = { isAnswered: true, isNew: true, linkedPersonId: null, sessionSeconds: null };
const GUEST_STYLES = readFileSync(
  new URL('../../../source/client/styles/guest.css', import.meta.url),
  'utf8',
);

function openGuestPage(): void {
  openWholePage({ family: { ...sceneFamily, isGuest: true } });
}

test('draws the tree of the start person', () => {
  const { history } = openWholePage();
  expect(personIdsIn({ inside: 'world', part: 'card' })).toContain('grandfather');
  expect(history.address.search).toBe('?view=canopy');
  expect(history.pushState).not.toHaveBeenCalled();
  expect(controlOf('person-panel').hidden).toBe(true);
});

test('opens on the person and the filters of the address', () => {
  const search = '?view=canopy&person=aunt&reach=complete&branches=bosque&life=living';
  const { history } = openWholePage({ search });
  expect(viewState).toMatchObject({
    branches: ['bosque'],
    reach: Reach.COMPLETE,
    selectedId: 'aunt',
    traits: { ...anyTrait, [TraitKind.LIVES]: [LifeState.LIVING] },
  });
  expect(controlOf('person-panel').textContent).toContain('Eva do Bosque');
  expect(controlOf('filters-badge').hidden).toBe(false);
  expect(controlOf('filters-badge').textContent).toBe('4');
  expect(history.address.search).toBe(search);
  expect(history).toHaveLength(1);
});

test('counts the filters of an address without a person', () => {
  openWholePage({ search: '?view=canopy&reach=complete&branches=bosque' });
  expect(controlOf('filters-badge').hidden).toBe(false);
  expect(controlOf('filters-badge').textContent).toBe('3');
});

test('opens the details of a person in the family view again', () => {
  const search = '?view=family&person=aunt&details';
  const { history } = openWholePage({ search });
  expect(viewState).toMatchObject({ focusedId: 'aunt', selectedId: 'aunt' });
  expect(controlOf('person-panel').hidden).toBe(false);
  expect(history.address.search).toBe(search);
  controlOf('close-panel').click();
  expect(history.address.search).toBe('?view=family&person=aunt');
});

test('hides the filters in the family view, which has none, and brings them back', () => {
  const { history } = openWholePage({ search: '?view=canopy&filters' });
  const button = controlOf('filters-button');
  const drawer = controlOf('filters-drawer');
  expect(button.hidden).toBe(false);
  expect(drawer.classList.contains('open')).toBe(true);
  controlLike({ data: { view: 'family' }, inside: 'views' }).fire('click');
  expect(button.hidden).toBe(true);
  expect(drawer.classList.contains('open')).toBe(false);
  expect(history.address.search).not.toContain('filters');
  controlLike({ data: { view: 'fan' }, inside: 'views' }).fire('click');
  expect(button.hidden).toBe(false);
});

test('opens no filters from an address of the family view', () => {
  const { history } = openWholePage({ search: '?view=family&filters' });
  expect(controlOf('filters-drawer').classList.contains('open')).toBe(false);
  expect(history.address.search).not.toContain('filters');
});

test('asks a new visitor of the published site who they are', () => {
  openWholePage({ hostname: PUBLISHED_HOST });
  expect(controlOf('start-modal').hidden).toBe(false);
  expect(currentViewerId()).toBeNull();
});

test('tells the story of the family on the first visit', () => {
  openWholePage({ stored: {} });
  expect(openingPersonId()).toBe('child');
  expect(openWindows().has(WindowName.OPENING)).toBe(true);
  expect(controlOf('hint').classList.contains('visible')).toBe(false);
  expect(storedText(StorageKey.OPENING)).not.toBeNull();
});

test.each(['map', 'family', 'fan'])('keeps a first visit on the linked view %s', async (view) => {
  const visitor = Promise.resolve(newVisitor);
  const { history } = openWholePage({ search: `?view=${view}`, stored: {}, visitor });
  await vi.advanceTimersByTimeAsync(OPENING_END_IN_MILLISECONDS);
  expect(viewState.view).toBe(view);
  expect(openWindows().has(WindowName.OPENING)).toBe(false);
  expect(openWindows().has(WindowName.TOUR)).toBe(false);
  expect(storedText(StorageKey.OPENING)).toBeNull();
  expect(history.address.search).toBe(`?view=${view}`);
});

test('keeps the linked view after the visitor says who they are', async () => {
  openWholePage({ hostname: PUBLISHED_HOST, search: '?view=map', stored: {} });
  controlLike({ data: { start: 'child' }, inside: 'start-modal' }).fire('click');
  await vi.advanceTimersByTimeAsync(OPENING_END_IN_MILLISECONDS);
  expect(viewState.view).toBe(ViewId.MAP);
  expect(openWindows().has(WindowName.OPENING)).toBe(false);
});

test('follows the back button to the person and the view before', () => {
  const { history } = openWholePage();
  controlLike({ data: { view: 'family' }, inside: 'views' }).fire('click');
  expect(viewState.view).toBe(ViewId.FAMILY);
  controlLike({ data: { focus: 'father' }, inside: 'reading-pane' }).fire('click');
  expect(history.address.search).toBe('?view=family&person=father');
  controlLike({ data: { focus: 'grandfather' }, inside: 'reading-pane' }).fire('click');
  expect(history.address.search).toBe('?view=family&person=grandfather');
  history.go(-1);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(viewState.focusedId).toBe('father');
  history.go(-1);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(viewState.focusedId).toBe('child');
  history.go(-1);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(viewState.view).toBe(ViewId.CANOPY);
  expect(history).toHaveLength(ENTRY_COUNT);
});

test.each([
  ['document=book', 'document'],
  ['journey', 'journey'],
  ['kinship=child,aunt', 'kinship-modal'],
  ['origins', 'origins-modal'],
  ['progress=2', 'progress-modal'],
  ['questions', 'questions-modal'],
  ['appearance', 'appearance-modal'],
  ['suggestion=aunt', 'suggestion-modal'],
  ['view-as', 'start-modal'],
])('opens the window of ?%s and leaves it with the back button', async (parameter, id) => {
  const { history } = openWholePage();
  history.pushState({ layers: [parameter.replace(/=.*/u, '')] }, '', `?view=canopy&${parameter}`);
  history.go(0);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(controlOf(id).hidden).toBe(false);
  expect(history.address.search).toBe(`?view=canopy&${parameter}`);
  history.go(-1);
  await vi.advanceTimersByTimeAsync(OPENING_END_IN_MILLISECONDS);
  expect(controlOf(id).hidden).toBe(true);
  expect(history.address.search).toBe('?view=canopy');
});

test.each([
  ['stories=discoveries,cases', WindowName.STORIES],
  ['stories=lago', WindowName.STORIES],
  ['timeline', WindowName.TIMELINE],
])('opens the screen of ?%s and leaves it with the back button', async (parameter, name) => {
  const { history } = openWholePage();
  history.pushState({ layers: [name] }, '', `?view=canopy&${parameter}`);
  history.go(0);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(openWindows().has(name)).toBe(true);
  expect(history.address.search).toBe(`?view=canopy&${parameter}`);
  history.go(-1);
  await vi.advanceTimersByTimeAsync(OPENING_END_IN_MILLISECONDS);
  expect(openWindows().has(name)).toBe(false);
  expect(history.address.search).toBe('?view=canopy');
});

test('opens the discoveries from their old address', () => {
  const { history } = openWholePage({ search: '?view=canopy&discoveries=cases' });
  expect(history.address.search).toBe('?view=canopy&stories=discoveries,cases');
});

test.each([WindowName.ARCHIVE, WindowName.GLOSSARY])(
  'opens the %s of the address and leaves it with the back button',
  (name) => {
    const { history } = openWholePage();
    history.pushState({ layers: [name] }, '', `?view=canopy&${name}`);
    history.go(0);
    vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
    expect(openWindows().has(name)).toBe(true);
    history.go(-1);
    vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
    expect(openWindows().has(name)).toBe(false);
    expect(history.address.search).toBe('?view=canopy');
  },
);

test('opens a visit on the window of its address, above the person', () => {
  const { history } = openWholePage({ search: '?view=canopy&person=aunt&documents' });
  expect(openWindows().has(WindowName.ARCHIVE)).toBe(true);
  expect(controlOf('person-panel').hidden).toBe(false);
  expect(history.address.search).toBe('?view=canopy&person=aunt&archive');
  closeWindow(WindowName.ARCHIVE);
  expect(history.address.search).toBe('?view=canopy&person=aunt');
  expect(history).toHaveLength(1);
});

test('returns from a document to the archive that it was opened from', () => {
  const { history } = openWholePage({ search: '?view=canopy&archive' });
  pageAction('openDocument')('book');
  expect(history.address.search).toBe('?view=canopy&archive&document=book');
  controlOf('document-close').click();
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(history.address.search).toBe('?view=canopy&archive');
  expect(openWindows().has(WindowName.ARCHIVE)).toBe(true);
  pageAction('openDocument')('book');
  controlLike({ data: { person: anyValue }, inside: 'document-original' }).fire('click');
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(openWindows().has(WindowName.ARCHIVE)).toBe(false);
  expect(history.address.search).toBe('?view=canopy&person=grandfather');
});

test('starts as usual for an address with wrong values and corrects it', () => {
  const search = '?view=fan&person=stranger&document=stranger&kinship=child,child&other=1';
  const { history } = openWholePage({ search });
  expect(history.address.search).toBe('?view=fan');
  expect(history).toHaveLength(1);
  expect(controlOf('person-panel').hidden).toBe(true);
  expect(controlOf('document').hidden).toBe(true);
});

test('refuses a page without its family', () => {
  const family = structuredClone(sceneFamily);
  Reflect.deleteProperty(family, 'documents');
  expect(() => openWholePage({ family })).toThrow(UnreadableFamilyError);
  expect(controlsLike({ inside: 'world', part: 'card' })).toHaveLength(0);
});

test.each([
  { data: { element: 'notifications-button' } },
  { data: { element: 'suggestion-button' } },
  { data: { opens: 'book' } },
  { data: { opens: 'suggestions' } },
])('hides %s from a guest', (look) => {
  openGuestPage();
  const control = controlLike(look);
  const holder = holderLike({ data: { familyOnly: anyValue } }, control);
  expect(holder).not.toBeNull();
  expect(GUEST_STYLES).toContain("[data-access='guest'] [data-family-only] {\n  display: none;");
});

test.each(['access', 'alerts', 'history'])('never offers %s to a guest', async (name) => {
  openGuestPage();
  await Promise.resolve();
  expect(controlsLike({ data: { opens: name } })).toHaveLength(0);
});

test.each([['the book', 'openBook', 'book-modal']] as const)(
  'opens nothing when a guest asks for %s',
  (_name, action, windowElement) => {
    openGuestPage();
    pageAction(action)();
    expect(controlOf(windowElement).hidden).toBe(true);
  },
);

test('opens no suggestions when a guest asks for them', () => {
  openGuestPage();
  pageAction('openSuggestions')();
  expect(openWindows().size).toBe(0);
});
