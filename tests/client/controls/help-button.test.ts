import { expect, test } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { hideHelpNote } from '#source/client/controls/help-note';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';

function explanationOf(button: FakeElement): string {
  hideHelpNote();
  button.fire('click');
  const note = controlLike({ part: 'help-note' });
  return note.hidden ? '' : note.textContent.trim();
}

function isShown(element: FakeElement | null): boolean {
  return element == null || (!element.hidden && isShown(element.parent));
}

test.each([
  '?view=canopy&person=grandfather',
  '?view=canopy&person=father',
  '?view=canopy&report=descendants',
])('explains something at every help mark of %s', (search) => {
  openWholePage({ search });
  const buttons = controlsLike({ data: { help: anyValue } }).filter((button) => isShown(button));
  expect(buttons.length).toBeGreaterThan(0);
  const silentButtons = buttons.filter((button) => explanationOf(button).length === 0);
  expect(silentButtons.map(({ dataset }) => dataset.help)).toStrictEqual([]);
});
