import { expect, test, vi } from 'vitest';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { MissingActionError } from '#source/errors/missing-action-error';

test('finds an action only after it is registered', () => {
  const renderPanel = vi.fn<() => void>();
  expect(() => pageAction('renderPanel')).toThrow(MissingActionError);
  registerPageActions({ renderPanel });
  pageAction('renderPanel')();
  expect(renderPanel).toHaveBeenCalledOnce();
});
