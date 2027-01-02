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
export const contextMenu: LazyPart = {
  actions: ['closeContextMenu', 'openContextMenu', 'openPersonMenu', 'viewAs'],
  load: async (): Promise<StartPart> => {
    const { startContextMenu } = await import('#source/client/context-menu/start-context-menu');
    return startContextMenu;
  },
  windowName: null,
};
export const fileExport: LazyPart = {
  actions: ['showFileExport'],
  load: async (): Promise<StartPart> => {
    const { startFileExport } = await import('#source/client/export/file-export');
    return startFileExport;
  },
  needsTexts: true,
  windowName: null,
};
export const searchDocuments: LazyPart = {
  actions: ['showFoundDocuments'],
  load: async (): Promise<StartPart> => {
    const { startSearchDocuments } = await import('#source/client/search/search-documents');
    return startSearchDocuments;
  },
  needsTexts: true,
  windowName: null,
};
