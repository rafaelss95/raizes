import { controlLike, controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';

export function closingPresses(dialogId: string): ReadonlyArray<boolean> {
  const dialog = controlOf(dialogId);
  const presses = [
    (): void => {
      controlLike({ inside: dialogId, part: 'close' }).fire('click');
    },
    (): void => {
      dialog.click();
    },
    (): void => {
      pressPageKey('Escape');
    },
  ];
  return presses.map((press) => {
    dialog.hidden = false;
    press();
    return dialog.hidden;
  });
}
