import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useKeyboardSpace } from '#source/client/design-system/use-keyboard-space';
import { settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';

const KEYBOARD_ATTRIBUTE = 'data-keyboard';
const KEYBOARD_HEIGHT_IN_PIXELS = 300;
const scrollIntoView = vi.fn<(place: object) => void>();

class FakeScreen extends EventTarget {
  height = innerHeight;
  offsetTop = 0;

  resizeTo(height: number): void {
    this.height = height;
    this.dispatchEvent(new Event('resize'));
  }
}

function Lifted(): ReactNode {
  const popup = useRef<HTMLDivElement>(null);
  useKeyboardSpace(popup);
  return (
    <div data-part="popup" ref={popup}>
      <input data-part="field" />
    </div>
  );
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => vi.useRealTimers());

test('makes room for the keyboard of a phone and takes it back', () => {
  showScreenPage({ isSmallScreen: true });
  Object.assign(Element.prototype, { scrollIntoView });
  const phone = new FakeScreen();
  vi.stubGlobal('visualViewport', phone);
  render(<Lifted />);
  const popup = screen.getByTestId('popup');
  phone.resizeTo(innerHeight - KEYBOARD_HEIGHT_IN_PIXELS);
  expect(popup).toHaveAttribute(KEYBOARD_ATTRIBUTE, 'open');
  expect(popup.style.getPropertyValue('--visual-height')).toBe(
    `${String(innerHeight - KEYBOARD_HEIGHT_IN_PIXELS)}px`,
  );
  expect(scrollIntoView).not.toHaveBeenCalled();
  settledAtOnce(() => {
    screen.getByRole('textbox').focus();
    vi.runAllTimers();
  });
  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
  phone.resizeTo(innerHeight);
  expect(popup).not.toHaveAttribute(KEYBOARD_ATTRIBUTE);
  expect(popup.style.getPropertyValue('--visual-height')).toBe('');
});

test('leaves a large screen as it is', () => {
  showScreenPage();
  const computer = new FakeScreen();
  vi.stubGlobal('visualViewport', computer);
  render(<Lifted />);
  computer.resizeTo(innerHeight - KEYBOARD_HEIGHT_IN_PIXELS);
  expect(screen.getByTestId('popup')).not.toHaveAttribute(KEYBOARD_ATTRIBUTE);
});
