import type { Line } from '#source/client/stories/story-lines';
import type { StoryVoice } from '#source/client/stories/story-voice';
import { family, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { lifeEvents } from '#source/client/family/life-events';
import { firmLevel, isWeakLink, LinkLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { ancestorDepths, byGender } from '#source/client/family/relatives';
import { factOf, placeOf } from '#source/client/stories/story-facts';
import { linesOf, mainPeople } from '#source/client/stories/story-lines';
import { fullName } from '#source/client/stories/story-names';
import { lineParagraphs } from '#source/client/stories/story-paragraphs';
import { createdVoice } from '#source/client/stories/story-voice';
import { listedText } from '#source/client/texts/joined-text';
import { storiesTexts, whenText } from '#source/client/texts/stories-texts';
import { greatest } from '#source/domain/extremes';

const datedFacts = [LifeFact.BIRTH, LifeFact.BAPTISM, LifeFact.MARRIAGE, LifeFact.DEATH];

export function branchStory(branchId: string): ReadonlyArray<StoryPart> {
  const voice = createdVoice(
    Math.max(
      0,
      family().branches.findIndex(({ id }) => id === branchId),
    ),
  );
  return mainPeople(branchId).flatMap((baseId) =>
    linesOf(baseId).map((line) => partOf(line, branchId, voice)),
  );
}

function earliestSentence(ids: ReadonlyArray<string>): string {
  const moments = ids.flatMap((id) =>
    datedFacts.flatMap((fact) => {
      const { moment = '', trust = null } = factOf(id, fact) ?? {};
      const isFirm = trust === LinkLevel.DOCUMENT && !storiesTexts.isLoose(moment);
      return isFirm && moment.length > 0 ? [moment] : [];
    }),
  );
  const [first] = moments.toSorted((one, other) => yearFirst(one).localeCompare(yearFirst(other)));
  return first == null ? '' : storiesTexts.earliest(whenText(first));
}

function partOf(line: Line, branchId: string, voice: StoryVoice): StoryPart {
  const id = line.people.at(-1) ?? '';
  const isMain = line.partnerId == null;
  return {
    id,
    paragraphs: lineParagraphs(line, branchId, voice),
    route: routeText(line),
    summary: isMain ? summaryText(id) : '',
    title: isMain ? '' : storiesTexts.partTitle(personOf(id).name),
    warnings: warningsOf(line),
  };
}

function routeText({ people }: Line): string {
  const events = people.flatMap((id) =>
    lifeEvents(id).filter(
      ({ fact, placeId }) => fact != null && family().places[placeId]?.area == null,
    ),
  );
  const sure = new Set(events.flatMap((event) => (event.isProbable ? [] : [event.placeId])));
  const names = [...new Set(events.map(({ placeId }) => placeId))].map((placeId) => {
    const { name } = placeOf(placeId);
    return sure.has(placeId) ? name : storiesTexts.probablePlace(name);
  });
  return names.length === 0 ? '' : storiesTexts.passedThrough(listedText(names));
}

function summaryText(id: string): string {
  const depths = ancestorDepths(id);
  const ancestors = [...depths.keys()].slice(1);
  return ancestors.length === 0
    ? ''
    : [
        storiesTexts.summary(firstName(id), ancestors.length, greatest([...depths.values()])),
        earliestSentence(ancestors),
      ]
        .join(' ')
        .trim();
}

function warningsOf({ inherited, people }: Line): ReadonlyArray<string> {
  const weak = people.filter((id) => isWeakLink(id));
  return [
    inherited.map((id) => storiesTexts.weakWhole(fullName(id), firmLevel(id))),
    weak.map((id) =>
      storiesTexts.weakAbove(fullName(id), byGender(id, storiesTexts.hisOrHer), firmLevel(id)),
    ),
  ].flat();
}

function yearFirst(moment: string): string {
  return moment.split('/').toReversed().join('/');
}

export type StoryPart = {
  id: string;
  paragraphs: ReadonlyArray<string>;
  route: string;
  summary: string;
  title: string;
  warnings: ReadonlyArray<string>;
};
