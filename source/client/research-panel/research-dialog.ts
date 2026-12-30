import type { ResearchBranch } from '#source/client/research-panel/research-client';
import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  closeSheet,
  isSheetOpen,
  listenToSheet,
  showSheet,
  startSheet,
} from '#source/client/dialogs/sheet';
import { fileRefusal } from '#source/client/forms/attachment-rules';
import { elementOf } from '#source/client/page/dom';
import { loadResearch, sendFind } from '#source/client/research-panel/research-client';
import {
  branchActionsHtml,
  branchesHtml,
  branchTabsHtml,
  branchHtml,
  branchTitleHtml,
  findFormHtml,
  panelTitleHtml,
  researchMessageHtml,
  ResearchTab,
  tabOfBranch,
} from '#source/client/research-panel/research-markup';
import { botRequestText, researchTexts } from '#source/client/texts/research-texts';

const sheet = { element: 'research-modal', name: WindowName.RESEARCH };
const screen: ResearchScreen = {
  branches: [],
  files: [],
  isBusy: false,
  loadNumber: 0,
  openId: '',
  tab: ResearchTab.TO_SEARCH,
};

function openResearch(id = ''): void {
  Object.assign(screen, { files: [], openId: id, tab: ResearchTab.TO_SEARCH });
  showSheet(sheet, id);
  headElement().innerHTML = panelTitleHtml();
  tabsElement().replaceChildren();
  bodyElement().innerHTML = researchMessageHtml(researchTexts.loading, false);
  footElement().replaceChildren();
  load().catch(ignoreFailure);
}

export function startResearch(): void {
  const dialog = elementOf(sheet.element, HTMLElement);
  registerPageActions({ openResearch });
  startSheet(sheet, openResearch);
  listenToSheet(sheet, pressButton, send);
  dialog.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLInputElement && target.files != null) {
      chooseFiles([...target.files]);
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('research-body', HTMLElement);
}

function chooseFiles(files: ReadonlyArray<File>): void {
  const refusals = files.flatMap((file, index) => fileRefusal(file, index) ?? []);
  const [firstRefusal] = refusals;
  screen.files = refusals.length === 0 ? files : [];
  elementOf('find-file-names', HTMLElement).textContent =
    screen.files.length === 0
      ? researchTexts.attach
      : screen.files.map(({ name }) => name).join(', ');
  showHint(firstRefusal ?? researchTexts.findHint, refusals.length > 0);
}

async function copyRequest(branch: ResearchBranch): Promise<void> {
  try {
    await navigator.clipboard.writeText(botRequestText(branch));
    pageAction('showToast')(researchTexts.copied);
  } catch {
    getSelection()?.selectAllChildren(elementOf('bot-request', HTMLElement));
    pageAction('showToast')(researchTexts.copyFailed);
  }
}

function footElement(): HTMLElement {
  return elementOf('research-foot', HTMLElement);
}

function headElement(): HTMLElement {
  return elementOf('research-head', HTMLElement);
}

async function load(): Promise<void> {
  screen.loadNumber += 1;
  const { loadNumber } = screen;
  const role = await loadRole();
  const { branches, failure } = role.isAdministrator
    ? await loadResearch()
    : { branches: [], failure: role.failure };
  if (loadNumber !== screen.loadNumber || !isSheetOpen(sheet)) {
    return;
  }
  screen.branches = branches;
  if (failure != null) {
    bodyElement().innerHTML = researchMessageHtml(failure, true);
  } else if (role.isAdministrator) {
    showBranch(screen.openId);
  } else {
    closeSheet(sheet);
  }
}

function openedBranch(): ResearchBranch | null {
  return screen.branches.find(({ id }) => id === screen.openId) ?? null;
}

function pressBranchButton({ dataset }: HTMLButtonElement): void {
  const branch = openedBranch();
  if (branch == null) {
    return;
  }
  if (dataset.copy != null) {
    copyRequest(branch).catch(ignoreFailure);
  } else if (dataset.found != null) {
    screen.files = [];
    footElement().innerHTML = findFormHtml();
  } else if (dataset.cancel != null) {
    footElement().innerHTML = branchActionsHtml(branch);
  }
}

function pressButton(button: HTMLButtonElement): void {
  const { back, branchId, retry, tab } = button.dataset;
  const chosen = Object.values(ResearchTab).find((each) => each === tab);
  if (chosen != null) {
    screen.tab = chosen;
    showBranches();
    tabsElement().querySelector<HTMLElement>(`[data-tab="${chosen}"]`)?.focus();
  } else if (branchId != null) {
    showBranch(branchId);
  } else if (back != null) {
    showBranches();
  } else if (retry == null) {
    pressBranchButton(button);
  } else {
    openResearch(screen.openId);
  }
}

async function send(): Promise<void> {
  const { files, isBusy, openId } = screen;
  const message = elementOf('find-note', HTMLTextAreaElement).value.trim();
  if (isBusy) {
    return;
  } else if (files.length === 0 && message.length === 0) {
    showHint(researchTexts.findMissing, true);
    return;
  }
  screen.isBusy = true;
  showHint(researchTexts.sending, false);
  const failure = await sendFind(openId, files, message);
  screen.isBusy = false;
  if (failure == null) {
    pageAction('showToast')(researchTexts.sent);
    await load();
  } else if (screen.openId === openId) {
    showHint(failure, true);
  } else {
    pageAction('showToast')(failure);
  }
}

function showBranch(id: string): void {
  screen.openId = id;
  const branch = openedBranch();
  if (branch == null) {
    showBranches();
    return;
  }
  screen.tab = tabOfBranch(branch);
  showSheet(sheet, id);
  headElement().innerHTML = branchTitleHtml(branch);
  tabsElement().replaceChildren();
  bodyElement().innerHTML = branchHtml(branch);
  footElement().innerHTML = branchActionsHtml(branch);
}

function showBranches(): void {
  screen.openId = '';
  showSheet(sheet);
  headElement().innerHTML = panelTitleHtml();
  tabsElement().innerHTML = branchTabsHtml(screen.branches, screen.tab);
  bodyElement().innerHTML = branchesHtml(screen.branches, screen.tab);
  footElement().replaceChildren();
}

function tabsElement(): HTMLElement {
  return elementOf('research-tabs', HTMLElement);
}

function showHint(text: string, isError: boolean): void {
  const hint = footElement().querySelector('[data-element="find-hint"]');
  if (hint != null) {
    hint.textContent = text;
    hint.classList.toggle('error', isError);
  }
}

type ResearchScreen = {
  branches: ReadonlyArray<ResearchBranch>;
  files: ReadonlyArray<File>;
  isBusy: boolean;
  loadNumber: number;
  openId: string;
  tab: ResearchTab;
};
