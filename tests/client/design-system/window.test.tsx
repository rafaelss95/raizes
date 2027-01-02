import type { ReactNode } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { MotionScope } from '#source/client/design-system/motion-scope';
import {
  Window,
  WindowHeight,
  WindowLayer,
  WindowTop,
  WindowValue,
  WindowWidth,
} from '#source/client/design-system/window';
import { useCloseGuard } from '#source/client/design-system/window-frame';
import { WindowFocus } from '#source/client/design-system/window-shell';
import { PageWindow } from '#source/client/features/common/page-window';
import { elementOf } from '#source/client/page/dom';
import { registerScreen } from '#source/client/windows/register-screen';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';

const COVERING = 'east';
const SCROLLED_IN_PIXELS = 90;
const TITLE = 'Lago';
const parts = { aside: 'Mar', foot: 'Ilha', mark: 'Selo', top: 'Praia' };
const onTitlePress = vi.fn<() => void>();
const onBack = vi.fn<() => void>();
const canClose = vi.fn<() => boolean>();

function SampleScreen({ value }: ScreenProps): ReactNode {
  useCloseGuard(canClose);
  return (
    <PageWindow
      aside={parts.aside}
      back={{ label: 'Rio', onPress: onBack }}
      foot={parts.foot}
      height={WindowHeight.STEADY}
      isLive
      layer={WindowLayer.ABOVE}
      mark={parts.mark}
      onTitlePress={onTitlePress}
      title={TITLE}
      top={parts.top}
      topLook={WindowTop.TOOLS}
      width={WindowWidth.WIDE}
    >
      {value}
    </PageWindow>
  );
}

function CoveredScreen({ value }: ScreenProps): ReactNode {
  return (
    <PageWindow
      cover={value === COVERING ? <p>{COVERING}</p> : null}
      foot={parts.foot}
      title={TITLE}
      top={parts.top}
      valueUse={WindowValue.COVER}
    >
      {parts.aside}
    </PageWindow>
  );
}

beforeEach(async () => {
  onBack.mockClear();
  onTitlePress.mockClear();
  canClose.mockReset().mockReturnValue(true);
  showScreenPage({ isSmallScreen: true });
  await settled(() => registerScreen({ name: WindowName.TOUR, screen: SampleScreen }));
  await settled(() => showWindow(WindowName.TOUR, 'north'));
});

test('shows every part that a screen gives it', () => {
  const element = screen.getByRole('dialog', { name: TITLE });
  for (const text of [...Object.values(parts), 'north']) {
    expect(element).toHaveTextContent(text);
  }
  expect(screen.getByTestId('window-body')).toHaveAttribute('aria-live', 'polite');
  fireEvent.click(screen.getByRole('button', { name: 'Rio' }));
  expect(onBack).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: TITLE }));
  expect(onTitlePress).toHaveBeenCalledOnce();
  expect(element.dataset).toMatchObject({
    height: WindowHeight.STEADY,
    layer: WindowLayer.ABOVE,
    width: WindowWidth.WIDE,
  });
});

test('follows the address without closing and starts again from the top', async () => {
  const body = screen.getByTestId('window-body');
  body.scrollTop = 90;
  await settled(() => showWindow(WindowName.TOUR, 'south'));
  expect(screen.getByTestId('window-body')).toBe(body);
  expect(body).toHaveTextContent('south');
  expect(body.scrollTop).toBe(0);
});

test('stays open while its screen does not let it close', async () => {
  canClose.mockReturnValue(false);
  await settled(() => closeWindow(WindowName.TOUR));
  expect(openWindows().has(WindowName.TOUR)).toBe(true);
  canClose.mockReturnValue(true);
  await settled(() => closeWindow(WindowName.TOUR));
  expect(openWindows().has(WindowName.TOUR)).toBe(false);
});

test('holds the focus and shows the help beside the title when a window asks', async () => {
  await settled(() => closeWindow(WindowName.TOUR));
  render(
    <MotionScope>
      <Window
        closeLabel="Rio"
        focus={WindowFocus.HELD}
        help={parts.mark}
        title={TITLE}
        top={parts.top}
        topLook={WindowTop.CHOICES}
        width={WindowWidth.LARGE}
      >
        {parts.aside}
      </Window>
    </MotionScope>,
  );
  const element = screen.getByRole('dialog', { name: TITLE });
  expect(element).toHaveAttribute('data-width', WindowWidth.LARGE);
  expect(element).toHaveTextContent(parts.mark);
  expect(element).toHaveTextContent(parts.top);
  expect(elementOf('page-header', HTMLElement)).toHaveAttribute('aria-hidden', 'true');
});

test('keeps the place of the list and rests every part under a cover', async () => {
  await settled(() => registerScreen({ name: WindowName.BOOK, screen: CoveredScreen }));
  await settled(() => showWindow(WindowName.BOOK, ''));
  const element = screen.getAllByRole('dialog', { name: TITLE }).at(-1);
  expect.assert(element != null);
  const body = within(element).getByTestId('window-body');
  body.scrollTop = SCROLLED_IN_PIXELS;
  await settled(() => showWindow(WindowName.BOOK, COVERING));
  expect(within(element).getByText(COVERING)).not.toHaveAttribute('inert');
  expect(within(element).getByText(TITLE).parentElement).toHaveAttribute('inert');
  for (const text of [parts.top, parts.aside, parts.foot]) {
    expect(within(element).getByText(text)).toHaveAttribute('inert');
  }
  await settled(() => showWindow(WindowName.BOOK, ''));
  expect(body).not.toHaveAttribute('inert');
  expect(body.scrollTop).toBe(SCROLLED_IN_PIXELS);
  await settled(() => closeWindow(WindowName.BOOK));
});
