import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { pageWriter } from '#source/site-build/page-writer';

const BODY_WRITER = fileURLToPath(
  new URL('../../source/client/page/page-body.tsx', import.meta.url),
);

test('writes the page with pieces that bring their own styles', async () => {
  const { pageBodyHtml } = await pageWriter<BodyWriter>(BODY_WRITER);
  expect(pageBodyHtml({ brandLabel: 'Sample', updateText: '' })).toContain('page-island');
});

type BodyWriter = { pageBodyHtml: (texts: PageTexts) => string };

type PageTexts = { brandLabel: string; updateText: string };
