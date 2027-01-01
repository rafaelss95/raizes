import { ProbablePeople, viewState } from '#source/client/app/view-state';
import { changeFilter } from '#source/client/controls/filter-changes';
import { countPeople } from '#source/client/controls/probable-people';
import { elementOf } from '#source/client/page/dom';
import { probablePeopleTexts } from '#source/client/texts/probable-people-texts';

export function startProbablePeople(): void {
  elementOf('probable-button', HTMLElement).addEventListener('click', () => {
    changeFilter(() => {
      viewState.probablePeople = isShown() ? ProbablePeople.HIDDEN : ProbablePeople.SHOWN;
    });
    showCounts();
  });
  showCounts();
}

function isShown(): boolean {
  return viewState.probablePeople === ProbablePeople.SHOWN;
}

function showCounts(): void {
  const { firm, probable } = countPeople();
  const total = isShown() ? firm + probable : firm;
  elementOf('people-total', HTMLElement).textContent = probablePeopleTexts.total(total);
  elementOf('probable-button', HTMLElement).textContent = isShown()
    ? probablePeopleTexts.hide
    : probablePeopleTexts.show(probable);
}
