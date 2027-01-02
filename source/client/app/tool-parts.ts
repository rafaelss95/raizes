import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';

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
export const todayDates: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startTodayDates } = await import('#source/client/notifications/today-dates');
    return startTodayDates;
  },
  windowName: null,
};
export const traitFields: LazyPart = {
  actions: ['drawTraitFields', 'syncTraitFields'],
  load: async (): Promise<StartPart> => {
    const { startTraitFields } = await import('#source/client/controls/trait-fields');
    return startTraitFields;
  },
  windowName: null,
};
