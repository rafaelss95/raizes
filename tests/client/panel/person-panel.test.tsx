import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Place } from '#source/client/context-menu/menu-place';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { personOf, setFamily } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import {
  leavePanel,
  renderPanel,
  selectPerson,
  startPersonPanel,
} from '#source/client/panel/person-panel';
import { startSheetDrawing } from '#source/client/panel/sheet-drawing';
import { panelCopy } from '#source/client/texts/panel-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { buttonNamed } from '#tests/client/windows/served-screen';
import { sampleFamily } from '#tests/support/sample-family';

const CLOSE_MILLISECONDS = 280;
const GAP_IN_PIXELS = 6;
const actions = {
  leavePanel,
  openPersonMenu: vi.fn<(id: string, point: Place) => void>(),
  openSuggestion: vi.fn<(id: string | null) => void>(),
  updateHighlight: vi.fn<() => void>(),
  viewAs: vi.fn<(id: string) => void>(),
};

function panel(): HTMLElement {
  return elementOf('person-panel', HTMLElement);
}

function press(name: string): void {
  settledAtOnce(() => within(panel()).getByRole('button', { name }).click());
}

beforeEach(() => {
  vi.useFakeTimers();
  showScreenPage();
  showAddress('/');
  setFamily(sampleFamily);
  setViewer(null);
  Object.assign(viewState, { rootId: 'child', selectedId: null });
  vi.clearAllMocks();
  registerPageActions(actions);
  startSheetDrawing();
  startPersonPanel();
});

afterEach(() => {
  settledAtOnce(() => {
    leavePanel();
    vi.runAllTimers();
  });
  vi.useRealTimers();
});

test('opens on a person and empties only after the panel left', () => {
  settledAtOnce(() => selectPerson('father'));
  expect(panel()).toBeVisible();
  expect(panel()).toHaveAttribute('aria-label', panelCopy.sheetOf(personOf('father').name));
  expect(actions.updateHighlight).toHaveBeenCalledOnce();
  press(panelCopy.close);
  expect(panel()).not.toBeVisible();
  expect(panel()).toHaveTextContent('Beto Lago');
  settledAtOnce(() => {
    vi.advanceTimersByTime(CLOSE_MILLISECONDS);
  });
  expect(panel()).toBeEmptyDOMElement();
  expect(viewState.selectedId).toBeNull();
});

test('keeps the text of a panel that opens again while it closes', () => {
  settledAtOnce(() => selectPerson('mother'));
  settledAtOnce(() => leavePanel());
  settledAtOnce(() => selectPerson('mother'));
  settledAtOnce(() => {
    vi.runAllTimers();
  });
  expect(panel()).toBeVisible();
  expect(panel()).toHaveTextContent('Clara do Bosque');
});

test('starts each drawing from the top, with the lists folded', () => {
  settledAtOnce(() => selectPerson('mother'));
  const body = screen.getByTestId('sheet-body');
  settledAtOnce(() => renderPanel());
  expect(screen.getByTestId('sheet-body')).not.toBe(body);
});

test('answers the buttons at the foot of the sheet', () => {
  settledAtOnce(() => selectPerson('mother'));
  press(panelCopy.suggest);
  expect(actions.openSuggestion).toHaveBeenCalledExactlyOnceWith('mother');
  press(panelCopy.more);
  expect(actions.openPersonMenu).toHaveBeenCalledExactlyOnceWith(
    'mother',
    placeAt(0, -GAP_IN_PIXELS),
  );
  press(panelCopy.viewAs('Clara'));
  expect(actions.viewAs).toHaveBeenCalledExactlyOnceWith('mother');
});

test('puts the focus on the close button of the sheet', () => {
  settledAtOnce(() => selectPerson('mother'));
  settledAtOnce(() => pageAction('focusSheet')());
  expect(buttonNamed(panelCopy.close)).toHaveFocus();
});

test('closes with Escape from inside', () => {
  settledAtOnce(() => selectPerson('mother'));
  const close = buttonNamed(panelCopy.close);
  settledAtOnce(() => {
    fireEvent.keyDown(close, { key: 'Escape' });
  });
  expect(panel()).not.toBeVisible();
});

test('does not draw who is no longer chosen', () => {
  viewState.selectedId = 'mother';
  settledAtOnce(() => renderPanel());
  viewState.selectedId = 'father';
  settledAtOnce(() => startSheetDrawing());
  expect(panel()).toHaveTextContent('Clara do Bosque');
});
