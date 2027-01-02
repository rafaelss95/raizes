import { expect, test, vi } from 'vitest';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { render } from '#source/client/app/render';
import { viewState, ViewId } from '#source/client/app/view-state';
import { startViewDrawings } from '#source/client/views/start-view-drawings';
import { setViewDrawings } from '#source/client/views/view-drawings';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';

test.each([
  { look: { inside: 'reading-pane', part: 'portrait' }, view: ViewId.FAMILY },
  { look: { inside: 'world', role: 'button' }, view: ViewId.FAN },
  { look: { data: { level: anyValue }, inside: 'reading-pane' }, view: ViewId.GENERATIONS },
])('asks for the drawing of the view $view and draws it when it arrives', ({ look, view }) => {
  openWholePage();
  setViewDrawings(null);
  const redrawView = vi.fn<() => void>();
  registerPageActions({ redrawView });
  viewState.view = view;
  render(true);
  expect(redrawView).toHaveBeenCalledWith();
  expect(controlsLike(look)).toStrictEqual([]);
  startViewDrawings();
  pageAction('redrawView')();
  expect(controlsLike(look)).not.toStrictEqual([]);
});
