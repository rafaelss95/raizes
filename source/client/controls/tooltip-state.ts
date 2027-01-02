import { Store } from '#source/client/app/store';

export const tooltipState = new Store<TooltipState>(newTooltip());

export function changeTooltip(changes: Partial<TooltipState>): void {
  tooltipState.change({ ...tooltipState.current(), ...changes });
}

export function newTooltip(): TooltipState {
  return { button: null, isShown: false, text: '' };
}

type TooltipState = { button: HTMLElement | null; isShown: boolean; text: string };
