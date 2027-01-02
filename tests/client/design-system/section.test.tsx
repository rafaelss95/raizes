import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Section, SectionLook } from '#source/client/design-system/section';

const CONTENT = 'River';
const TITLE = 'Water';

test.each(Object.values(SectionLook))('puts the title above the content in the %s look', (look) => {
  const { container } = render(
    <Section look={look} title={TITLE}>
      {CONTENT}
    </Section>,
  );
  expect(screen.getByRole('heading', { level: 3, name: TITLE })).toBeVisible();
  expect(container).toHaveTextContent(`${TITLE}${CONTENT}`);
});
