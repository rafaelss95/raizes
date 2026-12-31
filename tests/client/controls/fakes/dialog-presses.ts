import { controlOf, press, pressPageKey } from '#tests/client/controls/fakes/controls-page';

export function closingPresses(dialogId: string): ReadonlyArray<boolean> {
  const dialog = controlOf(dialogId);
  const closings = [
    (): void => {
      press({ inside: dialogId, part: 'close' });
    },
    (): void => {
      dialog.click();
    },
    (): void => {
      pressPageKey('Escape');
    },
  ];
  return closings.map((close) => {
    dialog.hidden = false;
    close();
    return dialog.hidden;
  });
}
