import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';

export const personSheet: LazyPart = {
  actions: ['centerAboveSheet', 'clearSheet', 'drawSheet', 'focusSheet'],
  load: async (): Promise<StartPart> => {
    const { startSheetDrawing } = await import('#source/client/panel/sheet-drawing');
    return startSheetDrawing;
  },
  windowName: null,
};
