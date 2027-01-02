import { beforeEach, expect, test } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { pageAction } from '#source/client/app/page-actions';
import { viewState, ViewId } from '#source/client/app/view-state';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { selectPerson } from '#source/client/panel/person-panel';
import { viewCopy } from '#source/client/texts/view-texts';
import { switchView } from '#source/client/views/switch-view';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue, elementsLike, holderLike } from '#tests/client/scenes/fakes/element-look';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeElement as PageElement } from '#tests/client/scenes/fakes/fake-element';
import { familyWithPerson } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const PANE_END_IN_PIXELS = 4400;
const SECTION_HEIGHT_IN_PIXELS = 400;

function currentLevels(): ReadonlyArray<string | undefined> {
  return controlsLike({
    attributes: { 'aria-current': 'true' },
    inside: { inside: 'reading-pane', tag: 'nav' },
  }).map(({ dataset }) => dataset.generationLink);
}

function firstPersonIn(observer: FakeAppearanceObserver | null): FakeElement {
  const [group] = observer?.observed ?? [];
  const [person] = group == null ? [] : elementsLike({ data: { personRow: anyValue } }, group);
  return person ?? new PageElement();
}

function lastLevel(): string {
  return levels().at(-1) ?? '';
}

function levels(): ReadonlyArray<string> {
  return sections().flatMap(({ dataset }) => dataset.level ?? []);
}

function sections(): ReadonlyArray<FakeElement> {
  return controlsLike({ data: { level: anyValue }, inside: 'reading-pane' });
}

function scrollTo(top: number, gesture = 'wheel'): void {
  const pane = controlOf('reading-pane');
  Object.assign(pane, { clientHeight: 600, scrollHeight: 5000, scrollTop: top });
  for (const [index, section] of sections().entries()) {
    section.bounds = { ...section.bounds, top: index * SECTION_HEIGHT_IN_PIXELS - top };
  }
  pane.fire(gesture);
  pane.fire('scroll');
}

beforeEach(() => {
  openWholePage({ search: '?view=generations' });
});

test('begins on the generation of the start person', () => {
  const line = controlLike({ data: { personRow: 'child' }, inside: 'reading-pane' });
  expect(currentLevels()).toStrictEqual([
    holderLike({ data: { level: anyValue } }, line)?.dataset.level,
  ]);
});

test('marks the generation that the visitor reaches', () => {
  const [first, second] = levels();
  scrollTo(0);
  expect(currentLevels()).toStrictEqual([first]);
  scrollTo(SECTION_HEIGHT_IN_PIXELS);
  expect(currentLevels()).toStrictEqual([second]);
  scrollTo(PANE_END_IN_PIXELS);
  expect(currentLevels()).toStrictEqual([levels().at(-1)]);
});

test('goes to the generation of a link', () => {
  const last = lastLevel();
  controlLike({ data: { generationLink: last }, inside: 'reading-pane' }).fire('click');
  expect(currentLevels()).toStrictEqual([last]);
  const section = sections().at(-1);
  expect(section).toHaveProperty('scrollIntoView.mock.lastCall', [
    { behavior: 'smooth', block: 'start' },
  ]);
  openWholePage({ isMotionReduced: true, search: '?view=generations' });
  controlLike({ data: { generationLink: last }, inside: 'reading-pane' }).fire('click');
  expect(sections().at(-1)).toHaveProperty('scrollIntoView.mock.lastCall', [
    { behavior: 'auto', block: 'start' },
  ]);
});

test('centers a link before its letter grows', () => {
  const [first = ''] = levels();
  const link = controlLike({ data: { generationLink: first }, inside: 'reading-pane' });
  const index = controlLike({ inside: 'reading-pane', tag: 'nav' });
  const marks: (string | null)[] = [];
  index.scrollTo.mockImplementation(() => {
    marks.push(link.getAttribute('aria-current'));
  });
  link.fire('click');
  expect(marks).toStrictEqual(['false']);
  expect(link.getAttribute('aria-current')).toBe('true');
});

test('reveals each family when it comes into the screen', () => {
  const observer = FakeAppearanceObserver.last();
  const person = firstPersonIn(observer);
  observer?.appear(false);
  expect(person.animate).not.toHaveBeenCalled();
  observer?.appear(true);
  expect(person.animate.mock.calls.length).toBeGreaterThan(0);
  expect(observer?.observed.size).toBe(0);
});

test('begins on the person that was open in the other view', () => {
  openWholePage();
  selectPerson('grandfather');
  switchView(ViewId.GENERATIONS);
  const line = controlLike({ data: { personRow: 'grandfather' }, inside: 'reading-pane' });
  expect(currentLevels()).toStrictEqual([
    holderLike({ data: { level: anyValue } }, line)?.dataset.level,
  ]);
  controlLike({ data: { view: 'canopy' }, inside: 'views' }).fire('click');
  controlOf('reading-pane').fire('scroll');
  expect(currentLevels()).toHaveLength(1);
});

test('gathers the brothers and the cousins of each generation by family', () => {
  openWholePage({ family: wideFamily, search: '?view=generations' });
  const sisters = controlLike({ data: { personRow: 'one' }, inside: 'reading-pane' });
  const cousin = controlLike({ data: { personRow: 'cousin' }, inside: 'reading-pane' });
  const start = controlLike({ data: { personRow: 'line-1' }, inside: 'reading-pane' });
  expect(holderLike({ data: { level: anyValue } }, sisters)?.textContent).toContain(
    'filhas de Alma',
  );
  expect(holderLike({ data: { level: anyValue } }, cousin)).toBe(
    holderLike({ data: { level: anyValue } }, start),
  );
  expect(holderLike({ data: { level: anyValue } }, cousin)?.textContent).toContain('Primo');
});

test.each(['keydown', 'pointerdown'])(
  'follows a scroll that begins with %s after a link',
  (gesture) => {
    const [first] = levels();
    controlLike({ data: { generationLink: lastLevel() }, inside: 'reading-pane' }).fire('click');
    scrollTo(0, gesture);
    expect(currentLevels()).toStrictEqual([first]);
  },
);

test('stops waiting for the families of the page before', () => {
  const observer = FakeAppearanceObserver.last();
  expect(observer?.observed.size).toBeGreaterThan(0);
  pageAction('render')(true);
  expect(FakeAppearanceObserver.last()).not.toBe(observer);
  expect(observer?.observed.size).toBe(0);
});

test('lists only the people of the chosen confirmation', () => {
  const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?view=generations&confirmation=probable' });
  const rows = controlsLike({ data: { personRow: anyValue }, inside: 'reading-pane' });
  expect(rows.map(({ dataset }) => dataset.personRow)).toStrictEqual([
    'grandfather',
    'grandmother',
  ]);
  pageAction('openPerson')('child');
  expect(viewState.confirmations).toStrictEqual([LinkLevel.DOCUMENT, LinkLevel.PROBABLE]);
});

test('leaves the probable out of the list at first', () => {
  const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?view=generations' });
  const rows = controlsLike({ data: { personRow: anyValue }, inside: 'reading-pane' });
  expect(rows.map(({ dataset }) => dataset.personRow)).not.toContain('grandfather');
});

test('says that no one has the chosen confirmation', () => {
  openWholePage({ search: '?view=generations&confirmation=probable' });
  expect(controlOf('reading-pane').textContent).toContain(viewCopy.emptyHint);
});
