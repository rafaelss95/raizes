import { expect, test } from '@playwright/test';
import { readScreen } from '#tests/screens/accessibility';
import { keepPaintFresh } from '#tests/screens/fresh-paint';
import { pageFailures } from '#tests/screens/page-failures';
import { sceneName } from '#tests/screens/scene-name';
import { sceneTags } from '#tests/screens/scene-tag';
import { scenes } from '#tests/screens/scenes';
import { openScene } from '#tests/screens/screen-visit';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const scene of scenes) {
  const name = sceneName(scene);

  test(`keeps the screen ${name}`, { tag: sceneTags(scene) }, async ({ colorScheme, page }) => {
    await keepPaintFresh(page);
    await openScene(page, scene);
    await expect.soft(page).toHaveScreenshot(`${name}.png`);
    expect.soft(await readScreen(page, colorScheme ?? null)).toMatchSnapshot(`${name}.txt`);
    expect(await pageFailures(page)).toStrictEqual([]);
  });
}
