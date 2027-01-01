import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';

export const doubts: LazyPart = {
  actions: ['showDoubts'],
  load: async (): Promise<StartPart> => {
    const { startDoubtLines } = await import('#source/client/panel/doubt-lines');
    return startDoubtLines;
  },
  windowName: null,
};
export const levelMoves: LazyPart = {
  actions: ['showLevelMoves'],
  load: async (): Promise<StartPart> => {
    const { startLevelMoveLines } = await import('#source/client/panel/level-move-lines');
    return startLevelMoveLines;
  },
  windowName: null,
};
export const levelNote: LazyPart = {
  actions: ['explainLevels'],
  load: async (): Promise<StartPart> => {
    const { startLevelNote } = await import('#source/client/levels/level-note');
    return startLevelNote;
  },
  windowName: null,
};
