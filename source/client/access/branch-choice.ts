import type { AccessEmail } from '#source/client/access/access-client';
import type { AccessScreen, ChangeAnswer } from '#source/client/access/access-run';
import { changeBranches } from '#source/client/access/access-client';
import { nameOf } from '#source/client/access/access-markup';
import { isBusy, run } from '#source/client/access/access-run';
import { branchesAfterSwitch, branchNamesText } from '#source/client/access/branch-switches';
import { accessTexts, branchesChangedText } from '#source/client/texts/access-texts';

export function switchBranch(
  screen: AccessScreen,
  { checked, dataset }: HTMLInputElement,
  { draw, finish }: ScreenSteps,
): void {
  const entry = screen.emails.get(screen.shown);
  const { branch } = dataset;
  if (entry == null || branch == null) {
    return;
  } else if (isBusy(screen)) {
    draw(screen);
    return;
  }
  const branches = branchesAfterSwitch(entry, branch, checked);
  run(screen, accessTexts.saving, async () => {
    const failure = await changeBranches(entry.email, branches);
    const text = branchesChangedText(nameOf(entry), branchNamesText(branches));
    finish(screen, { ...entry, branches }, { failure, text });
  });
}

type ScreenSteps = {
  draw: (screen: AccessScreen) => void;
  finish: (screen: AccessScreen, entry: AccessEmail, answer: ChangeAnswer) => void;
};
