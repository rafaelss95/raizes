import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';

const ACTION = 'Mar';
const HINT = 'Rio';
const TITLE = 'Lago';

test.each(Object.values(EmptyPicture))('says what is missing beside the %s picture', (picture) => {
  render(
    <EmptyState hint={HINT} picture={picture} title={TITLE}>
      {ACTION}
    </EmptyState>,
  );
  expect(screen.getByTestId('empty')).toHaveTextContent(`${TITLE}${HINT}${ACTION}`);
});
