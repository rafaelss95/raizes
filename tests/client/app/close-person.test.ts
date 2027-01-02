import { expect, test, vi } from 'vitest';
import { closeOpenPerson } from '#source/client/app/close-person';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';

test('closes the open person once', () => {
  const renderPanel = vi.fn<() => void>();
  registerPageActions({ renderPanel });
  viewState.selectedId = 'ana';
  closeOpenPerson();
  closeOpenPerson();
  expect(viewState.selectedId).toBeNull();
  expect(renderPanel).toHaveBeenCalledOnce();
});
