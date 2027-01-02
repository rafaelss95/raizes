import { showIn } from '#source/client/app/react-root';
import { LeavesScreen } from '#source/client/features/scenery/leaves-screen';
import { elementOf } from '#source/client/page/dom';

export function startFallingLeaves(): void {
  showIn(elementOf('falling-leaves', HTMLElement), <LeavesScreen />);
}
