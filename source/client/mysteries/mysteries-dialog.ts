import type { Find } from '#source/client/mysteries/finds-client';
import type { Mystery } from '#source/client/mysteries/mysteries';
import type { MysterySection } from '#source/client/mysteries/mystery-section';
import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { isSheetOpen, listenToSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { isGuest } from '#source/client/family/family-store';
import { fileRefusal } from '#source/client/forms/attachment-rules';
import { openHypothesisReview } from '#source/client/forms/hypothesis-form';
import { agentPrompt } from '#source/client/mysteries/agent-prompt';
import { loadFinds, sendFind } from '#source/client/mysteries/finds-client';
import { mysteries, mysteryFor } from '#source/client/mysteries/mysteries';
import {
  findFormHtml,
  kindSelectHtml,
  listTitleHtml,
  mysteriesMessageHtml,
  mysteryActionsHtml,
  mysteryHtml,
  mysteryListHtml,
  MysteryTab,
  mysteryTabsHtml,
  mysteryTitleHtml,
  privateHtml,
  waitingListHtml,
} from '#source/client/mysteries/mysteries-markup';
import { waitingFinds, waitingMysteries } from '#source/client/mysteries/waiting-finds';
import { elementOf } from '#source/client/page/dom';
import { mysteriesTexts } from '#source/client/texts/mysteries-texts';

const sheet = { element: 'mysteries-modal', name: WindowName.MYSTERIES };
const screen: MysteriesScreen = {
  failure: null,
  files: [],
  finds: [],
  isAdministrator: false,
  isBusy: false,
  isRoleKnown: false,
  kind: null,
  openId: '',
  tab: MysteryTab.OPEN,
};

function openMysteries(value = ''): void {
  screen.tab = MysteryTab.OPEN;
  screen.kind = kindFrom(value);
  showMystery(value);
  if (screen.isAdministrator) {
    refreshFinds().catch(ignoreFailure);
  } else if (!screen.isRoleKnown && !isGuest()) {
    loadAdministrator().catch(ignoreFailure);
  }
}

export function startMysteries(): void {
  const dialog = elementOf(sheet.element, HTMLElement);
  Object.assign(screen, {
    failure: null,
    files: [],
    finds: [],
    isAdministrator: false,
    isRoleKnown: false,
  });
  registerPageActions({ openMysteries });
  startSheet(sheet, openMysteries);
  listenToSheet(sheet, pressButton, send);
  dialog.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('a, button, details') == null) {
      target.closest('.hypothesis')?.querySelector<HTMLElement>('.hypothesis-button')?.click();
    }
  });
  dialog.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement) {
      screen.kind = kindFrom(target.value);
      showSheet(sheet, screen.kind ?? '');
      showListBody();
    } else if (target instanceof HTMLInputElement && target.files != null) {
      chooseFiles([...target.files]);
    }
  });
  if (!isGuest()) {
    loadAdministrator().catch(ignoreFailure);
  }
}

function bodyElement(): HTMLElement {
  return elementOf('mysteries-body', HTMLElement);
}

function chooseFiles(files: ReadonlyArray<File>): void {
  const refusals = files.flatMap((file, index) => fileRefusal(file, index) ?? []);
  const [firstRefusal] = refusals;
  screen.files = refusals.length === 0 ? files : [];
  elementOf('find-file-names', HTMLElement).textContent =
    screen.files.length === 0
      ? mysteriesTexts.attach
      : screen.files.map(({ name }) => name).join(', ');
  showHint(firstRefusal ?? mysteriesTexts.findHint, refusals.length > 0);
}

async function copyPrompt(mystery: Mystery): Promise<void> {
  try {
    await navigator.clipboard.writeText(agentPrompt(mystery));
    pageAction('showToast')(mysteriesTexts.copied);
  } catch {
    getSelection()?.selectAllChildren(elementOf('agent-prompt', HTMLElement));
    pageAction('showToast')(mysteriesTexts.copyFailed);
  }
}

function footElement(): HTMLElement {
  return elementOf('mysteries-foot', HTMLElement);
}

function headElement(): HTMLElement {
  return elementOf('mysteries-head', HTMLElement);
}

function kindFrom(value: string): MysterySection | null {
  const listed = mysteries().map(({ section }) => [section, section] as const);
  return new Map<string, MysterySection>(listed).get(value) ?? null;
}

function kindsHtml(): string | null {
  switch (screen.tab) {
    case MysteryTab.OPEN:
      return kindSelectHtml(mysteries(), screen.kind);
    case MysteryTab.WAITING:
      return null;
  }
}

function listBodyHtml(): string {
  const { failure, finds, tab } = screen;
  switch (tab) {
    case MysteryTab.OPEN:
      return mysteryListHtml(mysteries(), screen.kind);
    case MysteryTab.WAITING:
      return failure == null
        ? waitingListHtml(waitingMysteries(finds))
        : mysteriesMessageHtml(failure, true);
  }
}

async function loadAdministrator(): Promise<void> {
  const { failure, isAdministrator } = await loadRole();
  if (failure != null) {
    return;
  }
  Object.assign(screen, { isAdministrator, isRoleKnown: true });
  if (isAdministrator) {
    await refreshFinds();
  }
}

function pressButton(button: HTMLButtonElement): void {
  const { back, hypothesisId, mysteryId, retry, tab } = button.dataset;
  const chosen = Object.values(MysteryTab).find((each) => each === tab);
  if (chosen != null) {
    screen.tab = chosen;
    showList();
    tabsElement().querySelector<HTMLElement>(`[data-tab="${chosen}"]`)?.focus();
  } else if (mysteryId != null) {
    showMystery(mysteryId);
  } else if (hypothesisId != null) {
    openHypothesisReview(hypothesisId, screen.openId);
  } else if (back != null) {
    showList();
  } else if (retry == null) {
    pressMysteryButton(button);
  } else {
    refreshFinds().catch(ignoreFailure);
  }
}

function pressMysteryButton({ dataset }: HTMLButtonElement): void {
  const mystery = mysteryFor(screen.openId);
  if (mystery == null) {
    return;
  }
  if (dataset.copy != null) {
    copyPrompt(mystery).catch(ignoreFailure);
  } else if (dataset.found != null) {
    screen.files = [];
    footElement().innerHTML = findFormHtml();
  } else if (dataset.cancel != null) {
    showPrivateParts(mystery);
  }
}

async function refreshFinds(): Promise<void> {
  const { failure, finds } = await loadFinds();
  Object.assign(screen, { failure, finds: failure == null ? finds : screen.finds });
  const mystery = mysteryFor(screen.openId);
  if (!isSheetOpen(sheet) || footElement().querySelector('form') != null) {
    return;
  }
  if (mystery == null) {
    showTabs();
    refreshWaitingList();
  } else {
    showPrivateParts(mystery);
  }
}

function refreshWaitingList(): void {
  switch (screen.tab) {
    case MysteryTab.OPEN:
      break;
    case MysteryTab.WAITING:
      showListBody();
  }
}

async function send(): Promise<void> {
  const { files, isBusy, openId } = screen;
  const message = elementOf('find-note', HTMLTextAreaElement).value.trim();
  if (isBusy) {
    return;
  } else if (files.length === 0 && message.length === 0) {
    showHint(mysteriesTexts.findMissing, true);
    return;
  }
  screen.isBusy = true;
  showHint(mysteriesTexts.sending, false);
  const failure = await sendFind(openId, files, message);
  screen.isBusy = false;
  if (failure == null) {
    pageAction('showToast')(mysteriesTexts.sent);
    if (screen.openId === openId) {
      footElement().replaceChildren();
    }
    await refreshFinds();
  } else if (screen.openId === openId) {
    showHint(failure, true);
  } else {
    pageAction('showToast')(failure);
  }
}

function showHint(text: string, isError: boolean): void {
  const hint = footElement().querySelector('[data-element="find-hint"]');
  if (hint != null) {
    hint.textContent = text;
    hint.classList.toggle('error', isError);
  }
}

function showList(): void {
  screen.openId = '';
  showSheet(sheet, screen.kind ?? '');
  headElement().innerHTML = listTitleHtml();
  showTabs();
  showListBody();
  footElement().replaceChildren();
}

function showListBody(): void {
  bodyElement().innerHTML = listBodyHtml();
}

function showMystery(id: string): void {
  const mystery = mysteryFor(id);
  if (mystery == null) {
    showList();
    return;
  }
  screen.openId = mystery.id;
  showSheet(sheet, mystery.id);
  headElement().innerHTML = mysteryTitleHtml();
  tabsElement().replaceChildren();
  bodyElement().innerHTML = mysteryHtml(mystery);
  footElement().replaceChildren();
  showPrivateParts(mystery);
}

function showPrivateParts(mystery: Mystery): void {
  const { failure, finds, isAdministrator } = screen;
  if (!isAdministrator) {
    return;
  }
  const waiting = waitingFinds(mystery.id, finds);
  const message = failure == null ? '' : mysteriesMessageHtml(failure, true);
  elementOf('mystery-private', HTMLElement).innerHTML =
    `${message}${privateHtml(mystery, waiting)}`;
  footElement().innerHTML = mysteryActionsHtml(waiting);
}

function showTabs(): void {
  const { isAdministrator, tab } = screen;
  const tabs = isAdministrator
    ? mysteryTabsHtml(tab, {
        [MysteryTab.OPEN]: mysteries().length,
        [MysteryTab.WAITING]: waitingMysteries(screen.finds).length,
      })
    : '';
  tabsElement().innerHTML = `${tabs}${kindsHtml() ?? ''}`;
  const select = tabsElement().querySelector('select');
  if (select != null) {
    enhanceSelect(select, false);
  }
}

function tabsElement(): HTMLElement {
  return elementOf('mysteries-tabs', HTMLElement);
}

type MysteriesScreen = {
  failure: string | null;
  files: ReadonlyArray<File>;
  finds: ReadonlyArray<Find>;
  isAdministrator: boolean;
  isBusy: boolean;
  isRoleKnown: boolean;
  kind: MysterySection | null;
  openId: string;
  tab: MysteryTab;
};
