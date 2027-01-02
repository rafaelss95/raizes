import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { RowList, RowLook } from '#source/client/design-system/row-list';

const WORDS = 'Words';

test.each(Object.values(RowLook))('lays out the %s row in the same order', (look) => {
  const handlePress = vi.fn<() => void>();
  render(
    <RowList.Root>
      <RowList.Row end="End" look={look} mark="Mark" onPress={handlePress}>
        {WORDS}
      </RowList.Row>
    </RowList.Root>,
  );
  const row = screen.getByRole('button');
  expect(screen.getByRole('listitem')).toContainElement(row);
  expect(row).toHaveTextContent('MarkWordsEnd');
  row.click();
  expect(handlePress).toHaveBeenCalledOnce();
});
