import { expect, test } from 'vitest';
import type { ControlElement } from '#tests/client/controls/fakes/control-element';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import { Reach } from '#source/client/app/view-state';
import { enhanceSelect, syncSelects } from '#source/client/controls/select-menu';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { suggestionCopy } from '#source/client/texts/forms-texts';
import {
  controlLike,
  controlOf,
  controlsLike,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const CLOSING_TIME = 190;
const FRAME_TIME = 20;
const LAST_OPTION_SCROLL = 70;
const OPTION_HEIGHT_IN_PIXELS = 40;

function partOf(field: string, look: ElementLook): FakeElement {
  return controlLike({ ...look, inside: field });
}

function personOptions(): ReadonlyArray<string> {
  return controlsLike({ inside: 'sample-field', part: 'select-option' }).map(
    ({ dataset }) => dataset.value ?? '',
  );
}

function sampleButton(): ControlElement {
  const select = elementOf('sample-person', HTMLSelectElement);
  const people = family().people.map(({ id, name }) => new Option(name, id));
  select.replaceChildren(new Option(suggestionCopy.generalPerson, ''), ...people);
  enhanceSelect(select, true);
  syncSelects();
  return controlOf('sample-person-button');
}

async function openReach(): Promise<ControlElement> {
  const button = controlOf('reach-select-button');
  button.click();
  await passTime(FRAME_TIME);
  return button;
}

test('opens the options and chooses one', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const popup = partOf('reach-field', { part: 'select-popup' });
  const button = await openReach();
  expect(popup.hidden).toBe(false);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  controlLike({ data: { value: 'siblings' }, inside: 'reach-field', part: 'select-option' }).fire(
    'click',
  );
  expect(controlOf('reach-select').value).toBe(Reach.SIBLINGS);
  expect(button.title).toBe('Siblings');
  expect(FakeElement.focused).toBe(button);
  await passTime(CLOSING_TIME);
  expect(popup.hidden).toBe(true);
});

test('closes with the button, Escape or a press outside', async () => {
  startSampleControls({ isMotionReduced: true });
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const popup = partOf('reach-field', { part: 'select-popup' });
  const button = await openReach();
  popup.fire('pointerdown');
  popup.fire('click');
  expect(popup.classList.contains('open')).toBe(true);
  button.click();
  await passTime(0);
  expect(popup.hidden).toBe(true);
  await openReach();
  controlOf('world').fire('pointerdown');
  await passTime(0);
  expect(popup.hidden).toBe(true);
  await openReach();
  pressPageKey('Escape');
  await passTime(0);
  expect(popup.hidden).toBe(true);
});

test('moves through the options with the keyboard', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const button = controlOf('reach-select-button');
  const list = partOf('reach-field', { role: 'listbox' });
  button.fire('keydown', { key: 'a' });
  expect(partOf('reach-field', { part: 'select-popup' }).hidden).toBe(true);
  button.fire('keydown', { key: 'ArrowDown' });
  await passTime(FRAME_TIME);
  for (const key of ['ArrowDown', 'End', 'ArrowUp', 'Home', 'a', 'ArrowDown', 'Enter']) {
    list.fire('keydown', { key });
  }
  expect(controlOf('reach-select').value).toBe(Reach.SIBLINGS);
  button.fire('keydown', { key: 'ArrowUp' });
  list.fire('keydown', { key: 'Enter' });
  expect(controlOf('reach-select').value).toBe(Reach.SIBLINGS);
});

test('leaves the list with Tab or Escape', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const popup = partOf('reach-field', { part: 'select-popup' });
  for (const key of ['Tab', 'Escape']) {
    await openReach();
    popup.fire('keydown', { key });
    await passTime(CLOSING_TIME);
    expect(popup.hidden).toBe(true);
  }
});

test('scrolls the list to the active option', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const list = partOf('reach-field', { role: 'listbox' });
  await openReach();
  list.clientHeight = 50;
  for (const [index, option] of controlsLike({
    inside: 'reach-field',
    part: 'select-option',
  }).entries()) {
    Object.assign(option, {
      offsetHeight: OPTION_HEIGHT_IN_PIXELS,
      offsetTop: OPTION_HEIGHT_IN_PIXELS * index,
    });
  }
  list.fire('keydown', { key: 'End' });
  expect(list.scrollTop).toBe(LAST_OPTION_SCROLL);
  list.fire('keydown', { key: 'Home' });
  expect(list.scrollTop).toBe(0);
});

test('aligns to the right a list that would leave the screen', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const popup = partOf('reach-field', { part: 'select-popup' });
  Object.assign(popup, { bounds: { right: 1200 } });
  await openReach();
  expect(popup.classList.contains('right')).toBe(true);
});

test('searches people by name or kinship', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  sampleButton().click();
  await passTime(FRAME_TIME + FRAME_TIME);
  const search = partOf('sample-field', { tag: 'input' });
  expect(FakeElement.focused).toBe(search);
  Object.assign(search, { value: 'beto' });
  search.fire('input');
  expect(personOptions()).toStrictEqual(['father']);
  search.fire('keydown', { key: 'Home' });
  search.fire('keydown', { key: 'End' });
  Object.assign(search, { value: 'nobody' });
  search.fire('input');
  search.fire('keydown', { key: 'ArrowDown' });
  search.fire('keydown', { key: 'Enter' });
  expect(partOf('sample-field', { part: 'select-empty' }).textContent).toBe(
    controlsCopy.nobodyFound,
  );
  Object.assign(search, { value: 'família toda' });
  search.fire('input');
  expect(personOptions()).toStrictEqual(['']);
});

test('keeps one list open at a time', async () => {
  startSampleControls({ isPhone: true });
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  await openReach();
  sampleButton().click();
  await passTime(CLOSING_TIME);
  expect(partOf('reach-field', { part: 'select-popup' }).hidden).toBe(true);
  expect(partOf('sample-field', { part: 'select-popup' }).hidden).toBe(false);
});

test('moves and chooses while the focus stays on the button', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const button = await openReach();
  const popup = partOf('reach-field', { part: 'select-popup' });
  button.fire('keydown', { key: 'Enter' });
  expect(controlOf('reach-select').value).toBe(Reach.DIRECT);
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Enter']) {
    button.fire('keydown', { key });
  }
  expect(controlOf('reach-select').value).toBe(Reach.SIBLINGS);
  await passTime(CLOSING_TIME);
  expect(popup.hidden).toBe(true);
});

test('stays open when it opens again before it finishes closing', async () => {
  startSampleControls();
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const button = await openReach();
  button.click();
  await openReach();
  await passTime(CLOSING_TIME);
  expect(partOf('reach-field', { part: 'select-popup' }).hidden).toBe(false);
});
