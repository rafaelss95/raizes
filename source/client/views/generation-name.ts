import type { GenerationName } from '#source/client/texts/view-texts';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { viewCopy } from '#source/client/texts/view-texts';

export function generationName(level: number, hasDirectRelatives: boolean): GenerationName {
  const younger = hasDirectRelatives ? viewCopy.descendantGeneration(-level) : null;
  if (level < 0) {
    return younger ?? viewCopy.youngerGeneration;
  }
  return level === 0 ? rootGeneration() : viewCopy.elderGeneration(level);
}

function rootGeneration(): GenerationName {
  const { rootId } = viewState;
  return isViewer(rootId) ? viewCopy.viewerGeneration : viewCopy.rootGeneration(firstName(rootId));
}
