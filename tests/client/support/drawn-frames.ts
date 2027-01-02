import { fireEvent } from '@testing-library/react';
import { useEffect, useEffectEvent } from 'react';

const FRAME_EVENT = 'drawn-frame';
const FRAME_IN_MILLISECONDS = 25;
const MILLISECONDS_PER_SECOND = 1000;
const clock = { now: 0 };

export function passSeconds(seconds: number): void {
  const count = Math.ceil((seconds * MILLISECONDS_PER_SECOND) / FRAME_IN_MILLISECONDS);
  for (let frame = 0; frame < count; frame += 1) {
    clock.now += FRAME_IN_MILLISECONDS;
    fireEvent(document, new Event(FRAME_EVENT));
  }
}

export function useDrawnFrame(draw: FrameDrawing): void {
  const handleFrame = useEffectEvent(() => draw(clock.now, FRAME_IN_MILLISECONDS));
  useEffect(() => {
    const listening = new AbortController();
    document.addEventListener(FRAME_EVENT, () => handleFrame(), { signal: listening.signal });
    return (): void => listening.abort();
  }, []);
}

type FrameDrawing = (now: number, elapsed: number) => void;
