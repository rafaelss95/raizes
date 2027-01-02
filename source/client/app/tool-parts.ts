import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { WindowName } from '#source/client/app/open-windows';

export const about = {
  actions: ['openAbout'],
  load: async (): Promise<StartPart> => {
    const { startAbout } = await import('#source/client/about/about-window');
    return startAbout;
  },
  windowName: WindowName.ABOUT,
} satisfies LazyPart;
export const absence = {
  actions: ['openAbsence'],
  load: async (): Promise<StartPart> => {
    const { startAbsence } = await import('#source/client/scenes/absence/absence-window');
    return startAbsence;
  },
  windowName: WindowName.ABSENCE,
} satisfies LazyPart;
export const contextMenu: LazyPart = {
  actions: ['closeContextMenu', 'openContextMenu', 'openPersonMenu', 'viewAs'],
  load: async (): Promise<StartPart> => {
    const { startContextMenu } = await import('#source/client/context-menu/start-context-menu');
    return startContextMenu;
  },
  windowName: null,
};
export const dots = {
  actions: ['openDots'],
  load: async (): Promise<StartPart> => {
    const { startDots } = await import('#source/client/scenes/family-dots/dots-window');
    return startDots;
  },
  windowName: WindowName.DOTS,
} satisfies LazyPart;
export const fileExport: LazyPart = {
  actions: ['showFileExport'],
  load: async (): Promise<StartPart> => {
    const { startFileExport } = await import('#source/client/export/file-export');
    return startFileExport;
  },
  needsTexts: true,
  windowName: null,
};
export const lineage = {
  actions: ['openLineage'],
  load: async (): Promise<StartPart> => {
    const { startLineage } = await import('#source/client/scenes/lineage/lineage-window');
    return startLineage;
  },
  windowName: WindowName.LINEAGE,
} satisfies LazyPart;
export const lives = {
  actions: ['openLives'],
  load: async (): Promise<StartPart> => {
    const { startLives } = await import('#source/client/scenes/lives/lives-window');
    return startLives;
  },
  windowName: WindowName.LIVES,
} satisfies LazyPart;
export const notifications = {
  actions: ['seeNews', 'showNews', 'toggleNotifications'],
  load: async (): Promise<StartPart> => {
    const { startNotifications } =
      await import('#source/client/notifications/notifications-window');
    return startNotifications;
  },
  windowName: WindowName.NOTIFICATIONS,
} satisfies LazyPart;
export const origins = {
  actions: ['openOrigins'],
  load: async (): Promise<StartPart> => {
    const { startOrigins } = await import('#source/client/origins/origins-window');
    return startOrigins;
  },
  windowName: WindowName.ORIGINS,
} satisfies LazyPart;
export const searchDocuments: LazyPart = {
  actions: ['showFoundDocuments'],
  load: async (): Promise<StartPart> => {
    const { startSearchDocuments } = await import('#source/client/search/search-documents');
    return startSearchDocuments;
  },
  needsTexts: true,
  windowName: null,
};
