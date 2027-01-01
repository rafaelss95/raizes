import { controlOf, press, pressPageKey } from '#tests/client/controls/fakes/controls-page';

export function closingPresses(windowId: string): ReadonlyArray<boolean> {
  const windowElement = controlOf(windowId);
  const closings = [
    (): void => press({ inside: windowId, part: 'close' }),
    (): void => windowElement.click(),
    (): void => pressPageKey('Escape'),
  ];
  return closings.map((close) => {
    windowElement.hidden = false;
    close();
    return windowElement.hidden;
  });
}
