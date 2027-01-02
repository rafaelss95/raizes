import { expect, test } from 'vitest';
import { screenProblems } from '#source/checks/screen-rules';
import { scriptFiles } from '#tests/support/script-files';

const DESIGN_SYSTEM_PATH = 'source/client/design-system/lake.tsx';
const SCREEN_PATH = 'source/client/features/lake/lake-screen.tsx';

test('draws every screen with the design system', () =>
  expect(scriptFiles().flatMap((file) => screenProblems(file))).toStrictEqual([]));

test.each([
  { path: SCREEN_PATH, text: 'const lake = <p>{name}</p>;' },
  { path: SCREEN_PATH, text: 'const lake = <Lake className="blue" />;' },
  { path: SCREEN_PATH, text: 'const lake = <Lake style={blue} />;' },
  { path: SCREEN_PATH, text: "import { motion } from 'motion/react';" },
  { path: SCREEN_PATH, text: "import { Dialog } from '@base-ui/react/dialog';" },
  { path: SCREEN_PATH, text: "import { River } from '#source/client/features/river/river';" },
  {
    path: DESIGN_SYSTEM_PATH,
    text: "import { family } from '#source/client/family/family-store';",
  },
  { path: DESIGN_SYSTEM_PATH, text: "const shown = { opacity: 1, transform: 'none' };" },
  { path: 'source/client/windows/lake.tsx', text: 'const lake = <p>{name}</p>;' },
])('refuses "$text" in $path', (file) => expect(screenProblems(file)).toHaveLength(1));

test.each([
  { path: SCREEN_PATH, text: 'const lake = <List.Root><Lake tone={blue} /></List.Root>;' },
  { path: SCREEN_PATH, text: "import { Card } from '#source/client/features/common/card';" },
  { path: SCREEN_PATH, text: "import { shore } from '#source/client/features/lake/shore';" },
  { path: DESIGN_SYSTEM_PATH, text: 'const lake = <p className="lake">{name}</p>;' },
  { path: DESIGN_SYSTEM_PATH, text: "import { Icon } from '#source/client/design-system/icon';" },
  { path: DESIGN_SYSTEM_PATH, text: "const shown = { transform: 'scale(1)' };" },
  { path: 'source/client/lake/lake.ts', text: 'export const lake = 1;' },
])('takes "$text" in $path', (file) => expect(screenProblems(file)).toStrictEqual([]));
