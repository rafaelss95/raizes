import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';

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
