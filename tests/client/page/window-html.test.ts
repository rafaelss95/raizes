import { expect, test } from 'vitest';
import { withWindows } from '#source/client/page/window-html';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlsLike } from '#tests/client/controls/fakes/controls-page';
import { reactWindows } from '#tests/client/windows/react-windows';

const LEAST_WINDOW_COUNT = 25;

function written(head: string, attributes = ''): string {
  return withWindows(
    `<template class="sample-modal"${attributes} data-window="sample" data-window-title="{page.sample}">${head}<p>Lago</p></template>`,
  );
}

test('lets every window of the page take the focus, say its name and close', () => {
  openWholePage();
  const windowElements = controlsLike({ role: 'dialog' }).filter(({ classList }) =>
    classList.contains('list-window'),
  );
  const closeButtons = windowElements.map(
    (inside) => controlsLike({ inside, part: 'close' }).length,
  );
  const names = windowElements.map((element) =>
    ['aria-label', 'aria-labelledby'].map((name) => element.getAttribute(name)).join(''),
  );
  const tabIndexes = windowElements.map((element) => element.getAttribute('tabindex'));
  expect(windowElements.length + reactWindows.length).toBeGreaterThan(LEAST_WINDOW_COUNT);
  expect(closeButtons).not.toContain(0);
  expect(names).not.toContain('');
  expect(new Set(tabIndexes)).toStrictEqual(new Set(['-1']));
});

test('names a window by its text when its head has no title of its own', () => {
  const html = written('<header data-window-head><i>Rio</i></header>');
  expect(html).toContain('data-page-aria-label="{page.sample}"');
  expect(html).toContain('<i>Rio</i><button');
  expect(html).not.toContain('<header');
  expect(html).not.toContain('sample-title');
});

test('names a window by the title that its head writes', () =>
  expect(written('<header data-window-head><h2 data-window-name>Rio</h2></header>')).toContain(
    'aria-labelledby="sample-title"',
  ));

test('keeps the other attributes of a window', () =>
  expect(written('', ' aria-describedby="sample-text"')).toContain(
    'aria-describedby="sample-text"',
  ));
