import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { ProposalScreen } from '#source/client/features/proposals/proposal-screen';
import { beginProposal } from '#source/client/proposals/proposal-flow';
import { registerScreen } from '#source/client/windows/register-screen';

const EMPTY_VALUE = '';

export function startProposal(): void {
  registerPageActions({ openProposal: () => showWindow(WindowName.PROPOSAL, EMPTY_VALUE) });
  registerScreen({
    name: WindowName.PROPOSAL,
    screen: ProposalScreen,
    shownValue: () => {
      beginProposal();
      return EMPTY_VALUE;
    },
  });
}
