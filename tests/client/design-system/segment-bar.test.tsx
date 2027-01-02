import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { SegmentBar, SegmentFill, SegmentLegend } from '#source/client/design-system/segment-bar';
import { progressTexts } from '#source/client/texts/progress-texts';

const segments = [
  { count: 3, fill: SegmentFill.SOLID },
  { count: 1, fill: SegmentFill.EMPTY },
];

test('gives each part a width in proportion to its count', () => {
  render(
    <MotionScope>
      <SegmentBar segments={segments} />
    </MotionScope>,
  );
  const parts = screen.getAllByTestId('segment-bar-part');
  expect(
    parts.map(({ dataset, style }) => ({ count: Number(style.flexGrow), fill: dataset.fill })),
  ).toStrictEqual(segments);
});

test('explains each fill in a list with a name', () => {
  const { document: text, legend } = progressTexts;
  render(<SegmentLegend items={[{ fill: SegmentFill.SOLID, text }]} label={legend} />);
  expect(screen.getByRole('list', { name: legend })).toHaveTextContent(text);
});
