import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { ViewId } from '#source/client/app/view-state';

export const fireflies: LazyPart = {
  actions: [],
  load: async (): Promise<StartPart> => {
    const { startFireflies } = await import('#source/client/scenes/timeline/fireflies');
    return startFireflies;
  },
  windowName: null,
};
export const map: LazyPart = {
  actions: ['renderMap', 'showRoute'],
  load: async (): Promise<StartPart> => {
    const { startMap } = await import('#source/client/scenes/map/map-view');
    return startMap;
  },
  windowName: null,
};
export const tree3D: LazyPart = {
  actions: ['openTree3D', 'renderTree3D', 'showInTree3D'],
  load: async (): Promise<StartPart> => {
    const { startTree3D } = await import('#source/client/scenes/tree-3d/tree-3d');
    return startTree3D;
  },
  windowName: null,
};
export const viewDrawings: LazyPart = {
  actions: ['redrawView'],
  load: async (): Promise<StartPart> => {
    const { startViewDrawings } = await import('#source/client/views/start-view-drawings');
    return startViewDrawings;
  },
  windowName: null,
};
export const viewParts = new Map<ViewId, LazyPart>([
  [ViewId.FAMILY, viewDrawings],
  [ViewId.FAN, viewDrawings],
  [ViewId.GENERATIONS, viewDrawings],
  [ViewId.MAP, map],
  [ViewId.TREE_3D, tree3D],
]);
