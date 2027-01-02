import { expect, test } from '@playwright/test';
import { filmed } from '#tests/screens/film';
import { films } from '#tests/screens/films';

const USUAL_TOLERANCE = 0.005;

test.describe.configure({ timeout: 180_000 });

for (const film of films) {
  test(`keeps the motion ${film.name}`, async ({ page }) => {
    const picture = await filmed(page, film);
    expect(picture).toMatchSnapshot(`film-${film.name}.png`, {
      maxDiffPixelRatio: 'tolerance' in film ? film.tolerance : USUAL_TOLERANCE,
      threshold: 0.2,
    });
  });
}
