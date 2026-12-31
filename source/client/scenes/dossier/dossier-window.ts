import '#source/client/scenes/dossier/dossier.css';
import type { DossierFile } from '#source/client/scenes/dossier/dossier-files';
import type { DossierChoice } from '#source/client/scenes/dossier/dossier-people';
import { explainMissingFile } from '#source/client/app/lazy-parts';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { shownAddress } from '#source/client/app/page-address';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { enhanceSelect } from '#source/client/controls/select-menu';
import { isGuest, isKnownPerson, personOf } from '#source/client/family/family-store';
import { pathStartId } from '#source/client/family/path-level';
import { elementOf } from '#source/client/page/dom';
import { shownModal } from '#source/client/page/modal-window';
import { dossierFile, DossierFormat } from '#source/client/scenes/dossier/dossier-files';
import {
  choicesHtml,
  DOSSIER_TITLE_ID,
  dossierHtml,
} from '#source/client/scenes/dossier/dossier-markup';
import { dossierChoices, DossierReach } from '#source/client/scenes/dossier/dossier-people';
import { dossierTexts, readyWithMissingText } from '#source/client/texts/dossier-texts';
import { MissingFileError } from '#source/errors/missing-file-error';

enum Stage {
  FAILED = 'failed',
  READY = 'ready',
  WAITING = 'waiting',
  WORKING = 'working',
}

const formats = Object.values(DossierFormat);
const state: DossierState = {
  addresses: new Map(),
  modal: null,
  personId: '',
  reach: DossierReach.PERSON,
  token: Symbol('dossier'),
};

export function startDossier(): void {
  registerPageActions({ openDossier });
  registerWindow(WindowName.DOSSIER, {
    close: () => {
      state.modal?.close();
    },
    open: openDossier,
  });
}

function chosen(): DossierChoice | null {
  const choices = dossierChoices(state.personId);
  return choices.find(({ reach }) => reach === state.reach) ?? null;
}

async function create(format: DossierFormat): Promise<void> {
  const choice = chosen();
  if (choice == null) {
    return;
  }
  const { token } = state;
  const isWanted = (): boolean => state.token === token;
  const showProgress = async (share: number, text: string): Promise<void> => {
    if (!isWanted()) {
      throw new DOMException(text, 'AbortError');
    }
    showShare(format, share);
    elementOf(`dossier-${format}-status`, HTMLElement).textContent = text;
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  };
  showShare(format, 0);
  showStage(format, Stage.WORKING, dossierTexts.preparing);
  try {
    const { name } = personOf(state.personId);
    const created = await dossierFile(format, { choice, name }, showProgress);
    if (isWanted()) {
      keepFile(format, created);
    }
  } catch (error) {
    if (!isWanted()) {
      return;
    }
    showStage(format, Stage.FAILED, dossierTexts.failure);
    if (error instanceof MissingFileError) {
      await explainMissingFile({
        address: shownAddress,
        onRetry: () => {
          create(format).catch(ignoreFailure);
        },
      });
    }
  }
}

function forgetFiles(): void {
  for (const address of state.addresses.values()) {
    URL.revokeObjectURL(address);
  }
  state.addresses.clear();
  state.token = Symbol('dossier');
}

function keepFile(format: DossierFormat, { file, missingCount }: DossierFile): void {
  const address = URL.createObjectURL(file);
  state.addresses.set(format, address);
  const save = elementOf(`dossier-${format}-save`, HTMLAnchorElement);
  save.href = address;
  save.download = file.name;
  showStage(format, Stage.READY, readyWithMissingText(missingCount));
  save.focus({ preventScroll: true });
}

function openDossier(personId = ''): void {
  if (isGuest()) {
    return;
  }
  state.personId = isKnownPerson(personId) ? personId : pathStartId();
  state.reach = DossierReach.PERSON;
  state.modal?.close();
  showWindow();
  showChoices();
}

function showChoices(): void {
  const { personId } = state;
  openedWindow(WindowName.DOSSIER, personId);
  const choices = dossierChoices(personId);
  if (!choices.some(({ reach }) => reach === state.reach)) {
    state.reach = DossierReach.PERSON;
  }
  elementOf('dossier-choices', HTMLElement).innerHTML = choicesHtml(choices, state.reach);
  showFormats();
}

function showFormats(): void {
  forgetFiles();
  const pictureCount = (chosen()?.documents ?? []).flatMap(({ sheets }) => sheets).length;
  for (const format of formats) {
    const isEmpty = format === DossierFormat.ZIP && pictureCount === 0;
    showStage(format, Stage.WAITING, isEmpty ? dossierTexts.withoutDocuments : '');
    elementOf(`dossier-${format}-create`, HTMLButtonElement).disabled = isEmpty;
  }
}

function showStage(format: DossierFormat, stage: Stage, text: string): void {
  const button = elementOf(`dossier-${format}-create`, HTMLButtonElement);
  const isFailed = stage === Stage.FAILED;
  elementOf(`dossier-${format}-card`, HTMLElement).dataset.stage = stage;
  elementOf(`dossier-${format}-status`, HTMLElement).textContent = text;
  elementOf(`dossier-${format}-save`, HTMLElement).hidden = stage !== Stage.READY;
  button.hidden = stage === Stage.READY;
  button.disabled = stage === Stage.WORKING;
  button.textContent = isFailed ? dossierTexts.retry : dossierTexts[format].create;
}

function showShare(format: DossierFormat, share: number): void {
  elementOf(`dossier-${format}-progress`, HTMLElement).style.transform = `scaleX(${String(share)})`;
}

function showWindow(): void {
  const modal = shownModal({
    classNames: ['dossier', 'suggestion-modal'],
    html: dossierHtml(state.personId),
    onClose: () => {
      if (state.modal === modal) {
        forgetFiles();
        state.modal = null;
        closedWindow(WindowName.DOSSIER);
      }
    },
    titleId: DOSSIER_TITLE_ID,
  });
  state.modal = modal;
  const select = elementOf('dossier-person', HTMLSelectElement);
  enhanceSelect(select, true);
  select.addEventListener('change', () => {
    state.personId = select.value;
    showChoices();
  });
  elementOf('dossier-choices', HTMLElement).addEventListener('change', (event) => {
    const { target } = event;
    const value = target instanceof HTMLInputElement ? target.value : null;
    state.reach =
      Object.values(DossierReach).find((reach) => reach === value) ?? DossierReach.PERSON;
    showFormats();
  });
  modal.addEventListener('click', (event) => {
    const name = closestElement(event, 'button')?.dataset.format;
    const format = formats.find((each) => each === name);
    if (format != null) {
      create(format).catch(ignoreFailure);
    }
  });
}

type DossierState = {
  addresses: Map<DossierFormat, string>;
  modal: HTMLDialogElement | null;
  personId: string;
  reach: DossierReach;
  token: symbol;
};
