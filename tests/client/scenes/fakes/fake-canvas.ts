import type { CanvasCall } from '#tests/client/scenes/fakes/canvas-recording';
import type { GraphicsRecord } from '#tests/client/scenes/fakes/fake-graphics';
import { MissingElementError } from '#source/errors/missing-element-error';
import { ControlElement } from '#tests/client/controls/fakes/control-element';
import { recordingContext } from '#tests/client/scenes/fakes/canvas-recording';
import { fakeGraphics } from '#tests/client/scenes/fakes/fake-graphics';

const PICTURE_ADDRESS = 'data:image/png;base64,';

export class FakeCanvas extends ControlElement {
  static failingKind: string | null = null;
  static graphics: GraphicsRecord = { calls: [], failingCheck: null };
  static readonly #painted = new Set<FakeCanvas>();
  static picture: Blob | null = new Blob(['picture']);
  override bounds = { bottom: 700, height: 200, left: 0, right: 0, top: 500, width: 0 };
  readonly calls: CanvasCall[] = [];
  override clientHeight = 600;
  height = 150;
  width = 300;
  readonly #context = recordingContext(this.calls);

  static forgetPainted(): void {
    FakeCanvas.#painted.clear();
  }

  static paintedCanvases(): ReadonlyArray<FakeCanvas> {
    return [...FakeCanvas.#painted];
  }

  getContext(kind = '2d'): object | null {
    if (kind === FakeCanvas.failingKind) {
      return null;
    }
    FakeCanvas.#painted.add(this);
    return kind === '2d' ? this.#context : fakeGraphics(this, FakeCanvas.graphics);
  }

  setPointerCapture(pointerId: number): void {
    if (pointerId < 0) {
      throw new MissingElementError('pointer');
    }
  }

  toBlob(receive: (picture: Blob | null) => void): void {
    receive(FakeCanvas.picture);
  }

  toDataURL(): string {
    return PICTURE_ADDRESS;
  }
}

export function textsOn({ calls }: FakeCanvas): ReadonlyArray<string> {
  return calls.flatMap(({ name, text }) => (name === 'fillText' ? [text] : []));
}
