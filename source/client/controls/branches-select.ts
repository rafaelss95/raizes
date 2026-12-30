import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { Countdown } from '#source/client/controls/countdown';
import { closestElement, isHidden, isInside } from '#source/client/controls/elements';
import { changeFilter } from '#source/client/controls/filter-changes';
import { floatPopup, returnPopup } from '#source/client/controls/floating-popup';
import { allBranchIds } from '#source/client/family/branches';
import { family } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { listedText } from '#source/client/texts/stories-texts';

const CLOSE_DELAY_IN_MILLISECONDS = 200;
const closing = new Countdown();

export function branchesAfterToggle(
  allBranches: ReadonlyArray<string>,
  chosen: ReadonlyArray<string>,
  toggled: string,
): ReadonlyArray<string> {
  const remaining = chosen.filter((branch) => branch !== toggled);
  if (remaining.length === chosen.length) {
    return [...chosen, toggled];
  }
  return remaining.length === 0 ? allBranches : remaining;
}

export function chosenBranchesText(
  branches: ReadonlyArray<NamedBranch>,
  chosen: ReadonlyArray<string>,
): string {
  if (chosen.length === branches.length) {
    return controlsCopy.allBranches;
  }
  const names = branches.flatMap(({ id, name }) => (chosen.includes(id) ? [name] : []));
  return listedText(names.toSorted());
}

export function closeBranchList(): void {
  const list = listElement();
  if (isHidden(list)) {
    return;
  }
  list.classList.remove('open');
  closing.restart(() => {
    list.hidden = true;
    returnPopup(list);
  }, CLOSE_DELAY_IN_MILLISECONDS);
  buttonElement().setAttribute('aria-expanded', 'false');
}

export function startBranchesSelect(): void {
  const button = buttonElement();
  const list = listElement();
  button.addEventListener('click', () => {
    if (isHidden(list)) {
      openBranchList();
    } else {
      closeBranchList();
    }
  });
  button.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openBranchList();
      optionElements().at(0)?.focus();
    }
  });
  list.addEventListener('click', (event) => {
    toggleBranch(closestElement(event, '.multiselect-option'));
  });
  list.addEventListener('keydown', moveInList);
  listenOutsideList(button, list);
}

export function syncBranches(): void {
  elementOf('branches-text', HTMLElement).textContent = chosenBranchesText(
    family().branches,
    viewState.branches,
  );
  for (const option of optionElements()) {
    const isChosen = viewState.branches.includes(option.dataset.branch ?? '');
    option.setAttribute('aria-selected', String(isChosen));
  }
}

function buttonElement(): HTMLButtonElement {
  return elementOf('branches-button', HTMLButtonElement);
}

function listElement(): HTMLElement {
  return elementOf('branches-list', HTMLElement);
}

function listenOutsideList(button: HTMLElement, list: HTMLElement): void {
  const field = elementOf('branches-field', HTMLElement);
  document.addEventListener('pointerdown', (event) => {
    if (!isInside(field, event) && !isInside(list, event)) {
      closeBranchList();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !isHidden(list)) {
      closeBranchList();
      button.focus();
    }
  });
}

function moveInList(event: KeyboardEvent): void {
  const options = optionElements();
  const index = options.findIndex((option) => option.matches(':focus'));
  switch (event.key) {
    case ' ':
      toggleFocused(event, options[index]);
      break;
    case 'ArrowDown':
      event.preventDefault();
      options[Math.min(options.length - 1, index + 1)]?.focus();
      break;
    case 'ArrowUp':
      event.preventDefault();
      options[Math.max(0, index - 1)]?.focus();
      break;
    case 'Enter':
      toggleFocused(event, options[index]);
      break;
  }
}

function openBranchList(): void {
  const button = buttonElement();
  const list = listElement();
  closing.stop();
  pageAction('closeSelects')();
  list.hidden = false;
  floatPopup(list, button);
  requestAnimationFrame(() => {
    list.classList.add('open');
  });
  button.setAttribute('aria-expanded', 'true');
}

function optionElements(): ReadonlyArray<HTMLElement> {
  return [...listElement().querySelectorAll<HTMLElement>('.multiselect-option')];
}

function toggleBranch(option: HTMLElement | null): void {
  const branch = option?.dataset.branch;
  if (branch == null) {
    return;
  }
  changeFilter(() => {
    viewState.branches = branchesAfterToggle(allBranchIds(), viewState.branches, branch);
  });
}

function toggleFocused(event: KeyboardEvent, option?: HTMLElement): void {
  if (option != null) {
    event.preventDefault();
    toggleBranch(option);
  }
}

type NamedBranch = { id: string; name: string };
