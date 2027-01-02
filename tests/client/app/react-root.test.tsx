import { expect, test } from 'vitest';
import { leaveRoot, showIn } from '#source/client/app/react-root';
import { useFamily, useViewState } from '#source/client/app/use-page-state';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { settledAtOnce } from '#tests/client/windows/screen-page';
import { familyWith } from '#tests/support/linked-family';

function Sample(): string {
  const view = useViewState((state) => state.view);
  return `${view} ${String(useFamily().people.length)}`;
}

test('draws in an element of the page at once and follows the page', () => {
  const family = familyWith({});
  const count = String(family.people.length);
  setFamily(family);
  const element = document.createElement('div');
  settledAtOnce(() => showIn(element, <Sample />));
  expect(element.textContent).toBe(`${ViewId.CANOPY} ${count}`);
  settledAtOnce(() => {
    viewState.view = ViewId.FAN;
  });
  expect(element.textContent).toBe(`${ViewId.FAN} ${count}`);
  settledAtOnce(() => setFamily({ ...family, people: [] }));
  expect(element.textContent).toBe(`${ViewId.FAN} 0`);
  settledAtOnce(() => leaveRoot(element));
  expect(element.textContent).toBe('');
  viewState.view = ViewId.CANOPY;
});
