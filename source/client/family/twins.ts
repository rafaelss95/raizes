import { rememberedByPerson } from '#source/client/family/family-memory';
import { findPerson, personOf } from '#source/client/family/family-store';
import { byGender, childIds, isFemale } from '#source/client/family/relatives';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { twinTexts } from '#source/client/texts/twin-texts';

export const twinIds = rememberedByPerson((id): ReadonlyArray<string> => {
  const birthday = birthdayOf(id);
  const mother = findPerson(id)?.mother;
  return birthday == null || mother == null
    ? []
    : childIds(mother).filter((child) => child !== id && birthdayOf(child) === birthday);
});

export function twinWord(id: string): string | null {
  const twins = twinIds(id);
  return twins.length === 0 ? null : byGender(id, twinTexts.wordsFor(twins.length + 1).one);
}

export function twinsWord(ids: ReadonlyArray<string>): string {
  const { feminine, masculine } = twinTexts.wordsFor(ids.length).many;
  return ids.every((id) => isFemale(id)) ? feminine : masculine;
}

export function withTwinsTogether(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  const together = ids.flatMap((id) => [[id], twinIds(id)].flat());
  return [...new Set(together)].filter((id) => ids.includes(id));
}

function birthdayOf(id: string): string | null {
  const date = readFactDate(personOf(id).birth);
  return date == null || date.day === 0 ? null : [date.year, date.month, date.day].join('-');
}
