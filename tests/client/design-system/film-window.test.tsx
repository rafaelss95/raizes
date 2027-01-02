import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { filmTexts } from '#source/client/texts/film-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  opacityLater,
  startedMotion,
  startTimedMotion,
  stopTimedMotion,
} from '#tests/client/support/timed-motion';

beforeEach(startTimedMotion);

afterEach(stopTimedMotion);

test('appears at a steady pace', async () => {
  render(
    <MotionScope>
      <FilmWindow
        label={pageCopy.opening}
        look={FilmLook.OPENING}
        onEscape={vi.fn<() => void>()}
        reference={{ current: null }}
      >
        {filmTexts.skip}
      </FilmWindow>
    </MotionScope>,
  );
  const film = screen.getByRole('dialog');
  await startedMotion(film);
  const first = await opacityLater(film);
  const second = await opacityLater(film);
  const third = await opacityLater(film);
  expect(third).toBeLessThan(1);
  expect(third - second).toBeCloseTo(second - first);
});
