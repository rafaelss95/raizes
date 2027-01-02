import type { OpeningScene } from '#source/client/scenes/opening/opening-types';
import { isViewer } from '#source/client/app/viewer';
import { FilmStage } from '#source/client/design-system/film-ending';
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
import { greatest } from '#source/domain/extremes';

export const narrationAtStart: OpeningNarration = {
  ancestorCount: null,
  caption: '',
  extra: '',
  sentence: '',
  stage: FilmStage.GREETING,
};

export function isSameNarration(one: OpeningNarration, other: OpeningNarration): boolean {
  const isSameStage = one.stage === other.stage && one.ancestorCount === other.ancestorCount;
  return (
    isSameStage &&
    one.caption === other.caption &&
    one.extra === other.extra &&
    one.sentence === other.sentence
  );
}

export function openingNarration(scene: OpeningScene, time: number): OpeningNarration {
  const appeared = scene.nodes.filter((node) => node.level > 0 && time >= node.appearsAt);
  const appearedCount = distinctPersonCount(appeared);
  const level = Math.max(0, greatest(appeared.map((node) => node.level)));
  const stage = stageAt(scene, time, level);
  const isCounting = stage === FilmStage.COUNTING;
  return {
    ancestorCount: scene.depth === 0 ? null : appearedCount,
    caption: time > 0.6 && stage === FilmStage.GREETING ? greetingFor(scene.id) : '',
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

function stageAt({ arrival, depth }: OpeningScene, time: number, level: number): FilmStage {
  if (time > arrival + 1) {
    return FilmStage.READY;
  } else if (time >= arrival + 0.1) {
    return FilmStage.FINISHED;
  } else if (level === 0) {
    return FilmStage.GREETING;
  }
  return depth > 0 && time < arrival ? FilmStage.COUNTING : FilmStage.ARRIVED;
}

export type OpeningNarration = {
  ancestorCount: number | null;
  caption: string;
  extra: string;
  sentence: string;
  stage: FilmStage;
};
