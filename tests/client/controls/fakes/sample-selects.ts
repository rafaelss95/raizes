import type { StubbedActions } from '#tests/client/controls/fakes/started-controls';
import { Multiselect } from '#source/client/controls/multiselect';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { elementOf } from '#source/client/page/dom';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';

export const sampleBranches = ['lago', 'bosque'] as const;

export function startSampleSelects(
  look?: Parameters<typeof startSampleControls>[0],
): SampleSelects {
  const actions = startSampleControls(look);
  enhanceSelect(elementOf('reach-select', HTMLSelectElement), false);
  const choice: BranchChoice = { chosen: sampleBranches };
  const select = new Multiselect('branches', {
    all: (): ReadonlyArray<string> => sampleBranches,
    choose: (branches): void => {
      choice.chosen = branches;
      select.sync();
    },
    chosen: (): ReadonlyArray<string> => choice.chosen,
    text: (): string => choice.chosen.join(', '),
  });
  select.start();
  return { actions, choice };
}

type BranchChoice = { chosen: ReadonlyArray<string> };

type SampleSelects = { actions: StubbedActions; choice: BranchChoice };
