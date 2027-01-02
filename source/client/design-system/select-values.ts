import type { SelectOption } from '#source/client/design-system/select-types';
import { chosenText } from '#source/client/texts/controls-texts';

const SCREEN_EDGE_IN_PIXELS = 12;
const SIDE_EDGE_IN_PIXELS = 8;

export enum SelectLook {
  MULTIPLE = 'multiple',
  SEARCHED_MULTIPLE = 'searched-multiple',
  SEARCHED_SINGLE = 'searched-single',
  SINGLE = 'single',
}

export const popupPlacement = {
  align: 'start',
  collisionAvoidance: { align: 'shift', fallbackAxisSide: 'none', side: 'flip' },
  collisionPadding: {
    bottom: SCREEN_EDGE_IN_PIXELS,
    left: SIDE_EDGE_IN_PIXELS,
    right: SIDE_EDGE_IN_PIXELS,
    top: SCREEN_EDGE_IN_PIXELS,
  },
  positionMethod: 'fixed',
  sideOffset: 4,
} as const;

export function choicesAfter(
  options: ReadonlyArray<SelectOption>,
  values: ReadonlyArray<string>,
): ReadonlyArray<string> | null {
  return values.length === 0 || values.length === options.length ? null : values;
}

export function multipleText(
  options: ReadonlyArray<SelectOption>,
  values: ReadonlyArray<string> | null,
): string {
  return chosenText(options, values);
}

export function singleText(options: ReadonlyArray<SelectOption>, value: string): string {
  return options.find((option) => option.value === value)?.text ?? '';
}
