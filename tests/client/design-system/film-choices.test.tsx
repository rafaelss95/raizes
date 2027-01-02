import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ChoiceIcon, ChoiceLook, FilmChoices } from '#source/client/design-system/film-choices';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { openingTexts } from '#source/client/texts/opening-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  opacityLater,
  startedMotion,
  startTimedMotion,
  stopTimedMotion,
} from '#tests/client/support/timed-motion';

const FAST_OPACITY = 0.5;
const choice = {
  hint: '',
  icon: ChoiceIcon.TREE,
  look: ChoiceLook.MAIN,
  onPress: vi.fn<() => void>(),
  title: pageCopy.showMyFamily,
};

function choices(isOffered: boolean): ReactNode {
  return (
    <MotionScope>
      <FilmChoices choices={[choice]} isOffered={isOffered} question={openingTexts.whereToStart} />
    </MotionScope>
  );
}

beforeEach(startTimedMotion);

afterEach(stopTimedMotion);

test.each([
  { findMoving: (): HTMLElement => screen.getByText(openingTexts.whereToStart), name: 'question' },
  { findMoving: (): HTMLElement => screen.getByRole('button', { hidden: true }), name: 'choice' },
])('shows the $name fast at first', async ({ findMoving }) => {
  const { rerender } = render(choices(false));
  rerender(choices(true));
  const moving = findMoving();
  await startedMotion(moving);
  await opacityLater(moving);
  await expect(opacityLater(moving)).resolves.toBeGreaterThan(FAST_OPACITY);
});
