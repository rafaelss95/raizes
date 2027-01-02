import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { SheetTurns, SheetTurnsLook } from '#source/client/design-system/sheet-turns';
import { buttonNamed } from '#tests/client/windows/served-screen';

const NEXT = 'After';
const PLACE = '1/2';
const PREVIOUS = 'Before';

test.each(Object.values(SheetTurnsLook))(
  'turns the sheets, and stops at the end, in the %s look',
  (look) => {
    const handleNext = vi.fn<() => void>();
    const handlePrevious = vi.fn<() => void>();
    render(
      <SheetTurns
        look={look}
        next={{ isDisabled: false, label: NEXT, onPress: handleNext }}
        place={PLACE}
        previous={{ isDisabled: true, label: PREVIOUS, onPress: handlePrevious }}
      />,
    );
    expect(screen.getByText(PLACE)).toHaveAttribute('aria-live', 'polite');
    expect(buttonNamed(PREVIOUS)).toBeDisabled();
    buttonNamed(NEXT).click();
    expect(handleNext).toHaveBeenCalledOnce();
    expect(handlePrevious).not.toHaveBeenCalled();
  },
);
