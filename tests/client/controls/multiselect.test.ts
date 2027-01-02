import { expect, test, vi } from 'vitest';
import { choicesAfterToggle } from '#source/client/controls/multiselect';
import { controlLike, controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { sampleBranches, startSampleSelects } from '#tests/client/controls/fakes/sample-selects';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const CLOSING_IN_MILLISECONDS = 300;

test.each([
  { after: ['lago', 'bosque'], before: ['lago'], toggled: 'bosque' },
  { after: ['bosque'], before: ['lago', 'bosque'], toggled: 'lago' },
  { after: ['lago', 'bosque'], before: ['lago'], toggled: 'lago' },
])('turns $before into $after when $toggled is toggled', ({ after, before, toggled }) =>
  expect(choicesAfterToggle(sampleBranches, before, toggled)).toStrictEqual(after),
);

test('opens the list of branches and closes it with a press outside', () => {
  startSampleSelects();
  const button = controlOf('branches-button');
  button.click();
  expect(controlOf('branches-list').hidden).toBe(false);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  controlOf('viewport').fire('pointerdown');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('branches-list').hidden).toBe(true);
  expect(button.getAttribute('aria-expanded')).toBe('false');
  button.click();
  button.click();
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('branches-list').hidden).toBe(true);
});

test('takes a branch off the tree and puts it back', () => {
  const { choice } = startSampleSelects();
  const option = controlLike({ data: { option: 'lago' } });
  option.fire('click');
  expect(choice.chosen).toStrictEqual(['bosque']);
  expect(option.getAttribute('aria-selected')).toBe('false');
  expect(controlOf('branches-text').textContent).toBe('bosque');
  option.fire('click');
  expect(choice.chosen).toHaveLength(sampleBranches.length);
  expect(controlOf('branches-text').textContent).toBe('bosque, lago');
});

test('moves through the list with the keyboard and closes it with Escape', () => {
  const { choice } = startSampleSelects();
  const button = controlOf('branches-button');
  const list = controlOf('branches-list');
  button.fire('keydown', { key: 'ArrowDown' });
  expect(list.hidden).toBe(false);
  expect(FakeElement.focused?.dataset.option).toBe('bosque');
  list.fire('keydown', { key: 'ArrowDown' });
  expect(FakeElement.focused?.dataset.option).toBe('lago');
  list.fire('keydown', { key: 'Enter' });
  expect(choice.chosen).toStrictEqual(['bosque']);
  list.fire('keydown', { key: 'ArrowUp' });
  expect(FakeElement.focused?.dataset.option).toBe('bosque');
  list.fire('keydown', { key: 'a' });
  pressPageKey('Escape');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(list.hidden).toBe(true);
  expect(button.matches(':focus')).toBe(true);
});
