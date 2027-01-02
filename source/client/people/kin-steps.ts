import type { PreparationStep } from '#source/client/app/preparation-step';
import { hasChosenStart } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { family } from '#source/client/family/family-store';
import { kinGroupOf } from '#source/client/family/kin-groups';

export function kinSteps(): ReadonlyArray<PreparationStep> {
  const { rootId } = viewState;
  return hasChosenStart()
    ? family().people.map(({ id }) => (): void => {
        kinGroupOf(rootId, id);
      })
    : [];
}
