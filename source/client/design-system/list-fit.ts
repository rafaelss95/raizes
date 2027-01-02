import { createContext } from 'react';

export enum ListFit {
  PAGE_END = 'page-end',
  PAGE_START = 'page-start',
  WINDOW = 'window',
}

export const listAlignments = {
  [ListFit.PAGE_END]: 'end',
  [ListFit.PAGE_START]: 'start',
  [ListFit.WINDOW]: 'start',
} as const satisfies Record<ListFit, string>;
export const ListFitContext = createContext(ListFit.WINDOW);
