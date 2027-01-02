import type { ReactNode } from 'react';
import type { GenerationList } from '#source/client/views/current-generations';
import type { FanLayout } from '#source/client/views/fan-layout';
import { pageAction } from '#source/client/app/page-actions';

const store: DrawingStore = { drawings: null };

export function askForViewDrawings(): ViewDrawings | null {
  if (store.drawings == null) {
    pageAction('redrawView')();
  }
  return store.drawings;
}

export function setViewDrawings(drawings: ViewDrawings | null): void {
  store.drawings = drawings;
}

export function viewDrawings(): ViewDrawings | null {
  return store.drawings;
}

type DrawingStore = { drawings: ViewDrawings | null };

export type FaceFlight = {
  arrival: string;
  delay: number;
  departure: string;
  duration: number;
  id: string;
};

export type FanLook = {
  layout: FanLayout;
  litIds: ReadonlyArray<string>;
  selectedId: string | null;
};

export type GenerationsLook = { currentLevel: number | null; list: GenerationList };

export type PortraitLook = { id: string; isEntering: boolean };

export type ViewDrawings = {
  faces: (flights: ReadonlyArray<FaceFlight>) => ReactNode;
  fan: (look: FanLook) => ReactNode;
  fanFamilies: (look: FanLook) => ReactNode;
  generations: (look: GenerationsLook) => ReactNode;
  portrait: (look: PortraitLook) => ReactNode;
};
