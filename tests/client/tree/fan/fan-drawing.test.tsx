import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { TreeArea } from '#source/client/controls/drawer-space';
import { viewState, ViewId } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { FanDrawing } from '#source/client/tree/fan/fan-drawing';
import { fanLayout } from '#source/client/views/fan-layout';
import { sampleFamily } from '#tests/support/sample-family';

const SLICE_PATTERN = /data-quarters=/gu;

vi.mock(import('#source/client/controls/drawer-space'), () => ({
  treeArea: (): TreeArea => ({ height: 600, isCovered: false, left: 0, top: 0, width: 1200 }),
}));

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.branches = ['lago', 'bosque'];
  viewState.rootId = 'child';
  viewState.view = ViewId.FAN;
});

test('draws a slice for each ancestor and asks for the unknown ones', () => {
  const layout = fanLayout('child');
  const { container } = render(<FanDrawing layout={layout} litIds={null} selectedId={null} />);
  expect(container.innerHTML.match(SLICE_PATTERN)).toHaveLength(layout.sectors.length);
  expect(screen.getByRole('button', { name: 'Gil Lago Filho, Avô' })).toHaveTextContent('1930–');
  expect(
    screen.getByRole('button', { name: /^Pai de Clara do Bosque ainda não identificado\./u }),
  ).toBeVisible();
});

test('draws the selected sector last, above the others', () => {
  const layout = fanLayout('child');
  render(<FanDrawing layout={layout} litIds={null} selectedId="father" />);
  expect(screen.getAllByRole('button').at(-1)).toHaveAttribute('data-id', 'father');
});
