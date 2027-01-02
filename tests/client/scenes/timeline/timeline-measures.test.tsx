import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { TimelineYear } from '#source/client/scenes/timeline/timeline-years';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { measuredYears } from '#source/client/scenes/timeline/timeline-measures';
import { timelineYearList } from '#source/client/scenes/timeline/timeline-years';
import { datedFamily } from '#tests/support/dated-family';

const FACE_HEIGHT_IN_PIXELS = 44;
const ROW_TOP_IN_PIXELS = 500;
const missingYear: TimelineYear = { facts: [], gap: 0, passedCount: null, year: 0 };

test('measures the middle of a face where it rests, not where it starts to rise', () => {
  render(
    <div data-part="timeline-page">
      <ol>
        <li data-part="timeline-year">
          <h3 data-part="year-label">1930</h3>
          <div data-part="fact">
            <span data-part="portraits" />
          </div>
        </li>
      </ol>
    </div>,
  );
  const page = screen.getByTestId('timeline-page');
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ height: FACE_HEIGHT_IN_PIXELS, y: ROW_TOP_IN_PIXELS }),
  );
  Object.assign(page, { getBoundingClientRect: () => DOMRect.fromRect() });
  setFamily(datedFamily());
  setViewer('child');
  viewState.rootId = 'child';
  const [first = missingYear] = timelineYearList().years;
  const [year] = measuredYears(page, [first], 0);
  const middle = ROW_TOP_IN_PIXELS + first.gap + FACE_HEIGHT_IN_PIXELS / 2;
  expect(year?.facts.map(({ y }) => y)).toStrictEqual([middle]);
  expect(year?.labelMiddle).toBe(middle);
});
