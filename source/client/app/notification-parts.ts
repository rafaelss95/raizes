import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { WindowName } from '#source/client/app/open-windows';

export const notifications: LazyPart = {
  actions: ['seeNews', 'showNews', 'toggleNotifications'],
  load: async (): Promise<StartPart> => {
    const { startNotifications } =
      await import('#source/client/notifications/notifications-window');
    return startNotifications;
  },
  windowName: WindowName.NOTIFICATIONS,
};
export const todayDates: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startTodayDates } = await import('#source/client/notifications/today-dates');
    return startTodayDates;
  },
  windowName: null,
};
