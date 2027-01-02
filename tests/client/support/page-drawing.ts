import type { CanvasCall } from '#tests/client/scenes/fakes/fake-canvas';
import { recordingContext } from '#tests/client/scenes/fakes/fake-canvas';

const calls: CanvasCall[] = [];

export function drawing(): ReadonlyArray<CanvasCall> {
  return calls;
}

export function drawnTexts(): ReadonlyArray<string> {
  return calls.flatMap(({ name, text }) => (name === 'fillText' ? [text] : []));
}

export function forgetDrawing(): void {
  calls.length = 0;
}

export function recordDrawing(): void {
  forgetDrawing();
  Object.assign(HTMLCanvasElement.prototype, { getContext: () => recordingContext(calls) });
}
