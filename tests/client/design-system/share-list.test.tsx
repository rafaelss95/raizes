import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ShareColor } from '#source/client/design-system/share-color';
import { ShareList } from '#source/client/design-system/share-list';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';

const { reserved, unknown } = ancestorOriginTexts;

test('makes a button only of a band that leads somewhere', () => {
  const onPress = vi.fn<() => void>();
  render(
    <ShareList.Bands>
      <ShareList.Band color={ShareColor.FAINT} name={unknown} onPress={onPress} percent="50%" />
      <ShareList.Band color={ShareColor.PALE} name={reserved} percent="50%" />
    </ShareList.Bands>,
  );
  screen.getByRole('button').click();
  expect(onPress).toHaveBeenCalledOnce();
  expect(screen.getByRole('button')).toHaveTextContent(unknown);
});
