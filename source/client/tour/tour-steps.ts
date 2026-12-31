import type { TourText } from '#source/client/tour/tour-markup';
import { canEditPerson } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { isGuest } from '#source/client/family/family-store';
import { areFormerSpouses, childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { viewportElement, worldElement } from '#source/client/page/areas';
import { tourTexts } from '#source/client/texts/tour-texts';
import { isInsideBox } from '#source/client/tour/tour-placement';

const EDIT_BUTTON = '[data-element="person-panel"] [data-element="edit-from-panel"]';
const SEARCH_BUTTONS = '[data-element="search-trigger"], [data-element="search-button"]';
const SUGGEST_BUTTON = '[data-element="person-panel"] [data-element="suggest-from-panel"]';

export function tourSteps(): ReadonlyArray<StepMaker> {
  const { rootId } = viewState;
  if (cardOf(rootId) == null) {
    return [];
  }
  const chosen: ChosenPerson = { id: null };
  const beginnings = isViewer(rootId) || searchButton() != null ? [beginningStep] : [];
  const contributions = isGuest() ? [] : [(): TourStep => contributionStep(chosen.id ?? rootId)];
  return [beginnings, (): TourStep => sheetStep(rootId, chosen), contributions].flat();
}

function beginningStep(): TourStep {
  const { rootId } = viewState;
  return isViewer(rootId)
    ? { ...tourTexts.own, next: tourTexts.next, target: () => cardOf(rootId) }
    : { ...tourTexts.search, next: tourTexts.next, target: searchButton };
}

function cardOf(id: string): Element | null {
  return worldElement().querySelector(`.card[data-id="${CSS.escape(id)}"]`);
}

function contributionStep(personId: string): TourStep {
  return canEditPerson(personId)
    ? {
        ...tourTexts.edit,
        next: tourTexts.finish,
        onTouch: (): void => {
          pageAction('openEdit')(personId);
        },
        target: () => shownElement(EDIT_BUTTON),
      }
    : {
        ...tourTexts.suggest,
        next: tourTexts.finish,
        onTouch: (): void => {
          pageAction('openSuggestion')(personId);
        },
        target: () => shownElement(SUGGEST_BUTTON),
      };
}

function isShown(element: Element): boolean {
  return element.getBoundingClientRect().width > 0;
}

function searchButton(): Element | null {
  return shownElement(SEARCH_BUTTONS);
}

function sheetStep(rootId: string, chosen: ChosenPerson): TourStep {
  const id = chosen.id ?? visibleRelative(rootId);
  Object.assign(chosen, { id });
  return {
    ...tourTexts.sheet,
    next: tourTexts.openSheet,
    onNext: (): void => {
      pageAction('selectPerson')(id);
    },
    target: () => cardOf(id),
  };
}

function shownElement(selector: string): Element | null {
  return [...document.querySelectorAll(selector)].find((element) => isShown(element)) ?? null;
}

function visibleRelative(rootId: string): string {
  const partners = partnerIds(rootId).filter((id) => !areFormerSpouses(rootId, id));
  const relatives = [parentIds(rootId), childIds(rootId), partners].flat();
  const area = viewportElement().getBoundingClientRect();
  const visible = relatives.find((id) => {
    const card = cardOf(id);
    return card != null && isInsideBox(card.getBoundingClientRect(), area);
  });
  return visible ?? rootId;
}

type ChosenPerson = { id: string | null };

type StepActions = { onNext?: () => void; onTouch?: () => void; target: () => Element | null };

export type StepMaker = () => TourStep;

export type TourStep = StepActions & TourText;
