import { expect, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlMatching, controlOf } from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

function textOf([call]: ReadonlyArray<ReadonlyArray<unknown>>): Promise<string> {
  const [file] = call ?? [];
  return file instanceof File ? file.text() : Promise.resolve('');
}

test('offers the tree as a file from the menu', async () => {
  openWholePage();
  const createAddress = vi.spyOn(URL, 'createObjectURL');
  controlMatching('[data-opens="export"]').fire('click');
  expect(controlOf('export-modal').hidden).toBe(false);
  expect(controlOf('export-contents').textContent).toContain(String(sceneFamily.people.length));
  const name: unknown = expect.stringMatching(/^raizes-arvore-\d{4}-\d\d-\d\d\.ged$/u);
  expect(controlOf('export-save')).toHaveProperty('download', name);
  expect(createAddress).toHaveBeenCalledExactlyOnceWith(expect.any(File));
  await expect(textOf(createAddress.mock.calls)).resolves.toMatch(/^0 HEAD\r\n[^]*0 TRLR\r\n$/u);
});

test('gives a guest no file', () => {
  openWholePage({ family: { ...sceneFamily, isGuest: true } });
  const createAddress = vi.spyOn(URL, 'createObjectURL');
  pageAction('openExport')();
  expect(controlOf('export-modal').hidden).toBe(true);
  expect(createAddress).not.toHaveBeenCalled();
});
