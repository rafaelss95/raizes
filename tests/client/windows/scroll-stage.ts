import { fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { settled } from '#tests/client/windows/screen-page';

const HALF = 0.5;
export const STAGE_HEIGHT_IN_PIXELS = 500;
const STAGE_WIDTH_IN_PIXELS = 400;

export function measureStage(pageCount: number): void {
  const sizes = {
    clientHeight: STAGE_HEIGHT_IN_PIXELS,
    clientWidth: STAGE_WIDTH_IN_PIXELS,
    scrollHeight: STAGE_HEIGHT_IN_PIXELS * pageCount,
  };
  for (const name of ['clientHeight', 'clientWidth', 'scrollHeight'] as const) {
    vi.spyOn(Element.prototype, name, 'get').mockReturnValue(sizes[name]);
  }
  Object.assign(Element.prototype, {
    scrollTo(this: Element, { top }: ScrollToOptions): void {
      fireEvent.scroll(this, { target: { scrollTop: top } });
    },
  });
}

export async function pressMiddle(): Promise<void> {
  const press = new MouseEvent('click', { bubbles: true });
  Object.defineProperties(press, {
    offsetX: { value: STAGE_WIDTH_IN_PIXELS * HALF },
    offsetY: { value: STAGE_HEIGHT_IN_PIXELS * HALF },
  });
  const canvas = screen.getByTestId('scroll-stage-canvas');
  await settled(() => {
    fireEvent(canvas, press);
  });
}

export async function scrollStageTo(top: number): Promise<void> {
  const stage = screen.getByTestId('scroll-stage');
  await settled(() => {
    fireEvent.scroll(stage, { target: { scrollTop: top } });
  });
}
