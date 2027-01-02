import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { startDots } from '#source/client/scenes/family-dots/dots-window';
import { dotTexts, everyoneTitle } from '#source/client/texts/family-dots-texts';
import {
  drawing,
  drawnTexts,
  forgetDrawing,
  recordDrawing,
} from '#tests/client/support/page-drawing';
import { pressButton, showFilmPage } from '#tests/client/windows/film-page';
import { settled } from '#tests/client/windows/screen-page';
import { writtenFamily } from '#tests/support/written-family';

const HALF = 0.5;
const HEIGHT_IN_PIXELS = 500;
const WIDTH_IN_PIXELS = 400;
const openPerson = vi.fn<(id: string) => void>();

async function scrollTo(top: number): Promise<void> {
  await settled(() => {
    fireEvent.scroll(screen.getByTestId('scroll-stage'), { target: { scrollTop: top } });
  });
}

beforeEach(async () => {
  vi.clearAllMocks();
  recordDrawing();
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT_IN_PIXELS);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH_IN_PIXELS);
  Object.assign(Element.prototype, {
    scrollTo(this: Element, { top }: ScrollToOptions): void {
      fireEvent.scroll(this, { target: { scrollTop: top } });
    },
  });
  showFilmPage(startDots);
  registerPageActions({ openPerson });
  await settled(() => pageAction('openDots')());
});

afterEach(async () => {
  await settled(() => closeWindow(WindowName.DOTS));
  vi.restoreAllMocks();
});

test('draws one dot for each person', () => {
  forgetDrawing();
  fireEvent.scroll(screen.getByTestId('scroll-stage'), { target: { scrollTop: 0 } });
  expect(drawing().filter(({ name }) => name === 'arc')).toHaveLength(
    writtenFamily().people.length,
  );
});

test('joins the dots by side when the page scrolls', async () => {
  const { length } = writtenFamily().people;
  expect(screen.getByText(everyoneTitle(length))).toBeInTheDocument();
  await scrollTo(HEIGHT_IN_PIXELS);
  expect(screen.getByText(dotTexts.sides)).toBeInTheDocument();
  expect(drawnTexts()).toContain(dotTexts.fatherSide);
});

test('goes ahead and back with the buttons', async () => {
  await pressButton(dotTexts.ahead);
  expect(screen.getByText(dotTexts.sides)).toBeInTheDocument();
  await pressButton(dotTexts.back);
  expect(screen.queryByText(dotTexts.sides)).toBeNull();
});

test('names the pressed dot and opens the person', async () => {
  const canvas = screen.getByTestId('scroll-stage-canvas');
  const press = new MouseEvent('click', { bubbles: true });
  Object.defineProperties(press, {
    offsetX: { value: WIDTH_IN_PIXELS * HALF },
    offsetY: { value: HEIGHT_IN_PIXELS * HALF },
  });
  await settled(() => {
    fireEvent(canvas, press);
  });
  await pressButton(dotTexts.person);
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('child');
});
