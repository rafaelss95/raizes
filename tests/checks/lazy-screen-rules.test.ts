import { expect, test } from 'vitest';
import { lazyScreenProblems } from '#source/checks/lazy-screen-rules';
import { scriptFiles } from '#tests/support/script-files';

const LAKE_PATH = 'source/client/lake/lake.tsx';
const START_PATH = 'source/client/main.ts';
const DIALOG_IMPORT = "import { Dialog } from '@base-ui/react/dialog';";
const TEXTS_IMPORT = "import { pageCopy } from '#source/client/texts/page-texts';";
const SCREEN_IMPORT = "import { registerScreen } from '#source/client/windows/register-screen';";
const start = { path: START_PATH, text: "import { lake } from '#source/client/lake/lake';" };

test('loads every window after the first screen', () =>
  expect(lazyScreenProblems(scriptFiles())).toStrictEqual([]));

test.each([DIALOG_IMPORT, SCREEN_IMPORT, TEXTS_IMPORT])(
  'refuses "%s" in what the page starts with',
  (text) => expect(lazyScreenProblems([start, { path: LAKE_PATH, text }])).toHaveLength(1),
);

test.each([
  { page: "void import('#source/client/lake/lake');", text: DIALOG_IMPORT },
  { page: "import type { Lake } from '#source/client/lake/lake';", text: DIALOG_IMPORT },
  { page: start.text, text: "import type { Dialog } from '@base-ui/react/dialog';" },
])('takes "$text" behind "$page"', ({ page, text }) =>
  expect(
    lazyScreenProblems([
      { path: START_PATH, text: page },
      { path: LAKE_PATH, text },
    ]),
  ).toStrictEqual([]),
);
