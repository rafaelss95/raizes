import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ChoicePills, ChoicePillsLook } from '#source/client/design-system/choice-pills';
import { buttonNamed } from '#tests/client/windows/served-screen';

const LABEL = 'Water';
const options = [
  { text: 'River', value: 'river' },
  { isLocked: true, text: 'Lake', value: 'lake' },
];

test.each(Object.values(ChoicePillsLook))(
  'marks the chosen pill and tells of the other in the %s look',
  (look) => {
    const handleChoose = vi.fn<(value: string) => void>();
    render(
      <ChoicePills
        chosen="river"
        label={LABEL}
        look={look}
        onChoose={handleChoose}
        options={options}
      />,
    );
    expect(screen.getByRole('group', { name: LABEL })).toBeVisible();
    expect(buttonNamed('River')).toHaveAttribute('aria-pressed', 'true');
    expect(buttonNamed('Lake')).toHaveAttribute('aria-pressed', 'false');
    buttonNamed('Lake').click();
    expect(handleChoose).toHaveBeenCalledExactlyOnceWith('lake');
  },
);
