import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ShareColor } from '#source/client/design-system/share-color';
import { ShareRing } from '#source/client/design-system/share-ring';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';

const { chart, unknown } = ancestorOriginTexts;

test('draws each share as an arc of the circle, after the one before', () => {
  const arcs = [
    { color: ShareColor.GREEN, length: 60, start: 0 },
    { color: ShareColor.FAINT, length: 40, start: 60 },
  ];
  render(
    <ShareRing arcs={arcs} circleLength={100} label={chart}>
      {unknown}
    </ShareRing>,
  );
  expect(screen.getByRole('img', { name: chart })).toBeVisible();
  const drawn = screen.getAllByTestId('share-ring-arc');
  expect(drawn.map(({ dataset }) => dataset.color)).toStrictEqual(['green', 'faint']);
  expect(drawn.at(0)).toHaveAttribute('stroke-dasharray', '60 40');
  expect(drawn.at(1)).toHaveAttribute('stroke-dasharray', '40 60');
  expect(drawn.at(1)).toHaveAttribute('stroke-dashoffset', '-60');
});
