import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { leaveRoot, showIn } from '#source/client/app/react-root';
import { useFamily, useViewState } from '#source/client/app/use-page-state';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { pageBodyHtml } from '#source/client/page/page-body';
import { settledAtOnce } from '#tests/client/windows/screen-page';
import { familyWith } from '#tests/support/linked-family';

const CLIENT_FOLDER = join(import.meta.dirname, '../../../source/client');
const PLACE_PATTERN = /(?<=showIn\(\s*elementOf\(\s*')[\w-]+/gu;
const SCRIPT_PATTERN = /\.tsx?$/u;

function clientScripts(): string {
  return readdirSync(CLIENT_FOLDER, { encoding: 'utf8', recursive: true })
    .flatMap((file) =>
      SCRIPT_PATTERN.test(file) ? [readFileSync(join(CLIENT_FOLDER, file), 'utf8')] : [],
    )
    .join('\n');
}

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

test('has in the real page every place that React draws in', () => {
  const page = pageBodyHtml({ brandLabel: '', updateText: '' });
  const names = Array.from(clientScripts().matchAll(PLACE_PATTERN), ([name]) => name);
  expect(names).toContain('windows');
  expect(names.filter((name) => !page.includes(`data-element="${name}"`))).toStrictEqual([]);
});
