import type { OpeningScene } from '#source/client/scenes/opening/opening-types';
import { isViewer } from '#source/client/app/viewer';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { firstName } from '#source/client/family/names';
import { isFemale } from '#source/client/family/relatives';
import { distinctPersonCount } from '#source/client/scenes/opening/opening-placement';
import {
  ancestorCountText,
  descendantCountText,
  enteredGenerationText,
  Greeting,
  greetingText,
  openingTexts,
  unknownAncestorsText,
} from '#source/client/texts/opening-texts';

export enum NarrationStage {
  ARRIVED = 'arrived',
  COUNTING = 'counting',
  FINISHED = 'finished',
  GREETING = 'greeting',
  READY = 'ready',
}

export function openingNarration(scene: OpeningScene, time: number): OpeningNarration {
  const appeared = scene.nodes.filter((node) => node.level > 0 && time >= node.appearsAt);
  const appearedCount = distinctPersonCount(appeared);
  const level = Math.max(0, ...appeared.map((node) => node.level));
  const stage = stageAt(scene, time, level);
  const isCounting = stage === NarrationStage.COUNTING;
  return {
    ancestorCount: scene.depth === 0 ? null : appearedCount,
    caption: time > 0.6 && stage === NarrationStage.GREETING ? greetingFor(scene.id) : '',
    extra: isCounting ? generationText(scene, level) : descendantText(scene, time),
    sentence: sentenceText(scene, appearedCount),
    stage,
  };
}

export function whoText(id: string): string {
  return isViewer(id) ? openingTexts.you : firstName(id);
}

function descendantText({ arrival, descendantCount }: OpeningScene, time: number): string {
  return time > arrival + 0.8 && descendantCount > 0 ? descendantCountText(descendantCount) : '';
}

function generationText({ id, nodes }: OpeningScene, level: number): string {
  const generationNodes = nodes.filter((node) => node.level === level);
  return enteredGenerationText({
    count: distinctPersonCount(generationNodes),
    isWomenOnly: generationNodes.every((node) => isFemale(node.id)),
    isYou: isViewer(id),
    level,
  });
}

function greetingFor(id: string): string {
  if (isBirthdayToday(id)) {
    return greetingText(firstName(id), Greeting.BIRTHDAY);
  }
  return greetingText(firstName(id), isViewer(id) ? Greeting.VIEWER : Greeting.NAME);
}

function sentenceText({ depth, id }: OpeningScene, ancestorCount: number): string {
  return depth === 0
    ? unknownAncestorsText(whoText(id))
    : ancestorCountText(ancestorCount, whoText(id));
}

function stageAt({ arrival, depth }: OpeningScene, time: number, level: number): NarrationStage {
  if (time > arrival + 1) {
    return NarrationStage.READY;
  } else if (time >= arrival + 0.1) {
    return NarrationStage.FINISHED;
  } else if (level === 0) {
    return NarrationStage.GREETING;
  }
  return depth > 0 && time < arrival ? NarrationStage.COUNTING : NarrationStage.ARRIVED;
}

export type OpeningNarration = {
  ancestorCount: number | null;
  caption: string;
  extra: string;
  sentence: string;
  stage: NarrationStage;
};
