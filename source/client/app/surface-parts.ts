import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { filterSteps } from '#source/client/controls/filters-drawer';

export const filters: LazyPart = {
  actions: ['showFilters'],
  load: async (): Promise<StartPart> => {
    const { startDrawnFilters } = await import('#source/client/controls/drawn-filters');
    return startDrawnFilters;
  },
  prepare: () => Promise.resolve(filterSteps()),
  windowName: null,
};
export const legend: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startDrawnLegend } = await import('#source/client/controls/drawn-legend');
    return startDrawnLegend;
  },
  windowName: null,
};
export const menu: LazyPart = {
  actions: ['showMenu'],
  load: async (): Promise<StartPart> => {
    const { startDrawnMenu } = await import('#source/client/controls/drawn-menu');
    return startDrawnMenu;
  },
  windowName: null,
};
export const messages: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startDrawnMessages } = await import('#source/client/controls/drawn-messages');
    return startDrawnMessages;
  },
  windowName: null,
};
export const todayDates: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startTodayDates } = await import('#source/client/notifications/today-dates');
    return startTodayDates;
  },
  windowName: null,
};
