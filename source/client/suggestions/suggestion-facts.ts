import type { Person } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { parentIds } from '#source/client/family/relatives';
import { listedText } from '#source/client/texts/joined-text';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';

export function recordedFacts(person: Person): ReadonlyArray<RecordedFact> {
  const parents = parentIds(person.id).map((id) => personOf(id).name);
  return [
    factOf(suggestionsTexts.person, person.name),
    factOf(suggestionsTexts.birth, person.birth ?? person.shortBirth),
    factOf(suggestionsTexts.parents, listedText(parents)),
    factOf(suggestionsTexts.marriage, person.marriage ?? ''),
    ...(person.isDeceased === true
      ? [factOf(suggestionsTexts.death, person.death ?? person.shortDeath ?? '')]
      : []),
  ];
}

function factOf(label: string, text: string): RecordedFact {
  return { label, text: text.length === 0 ? suggestionsTexts.unknown : text };
}

type RecordedFact = { label: string; text: string };
