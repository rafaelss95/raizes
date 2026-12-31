import type { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { memoryLeadText } from '#source/client/texts/dates-texts';

export const dateNoticesTexts = {
  ownBirthday: 'Feliz aniversário!',
  ownBirthdayDetail: 'Hoje o dia é seu.',
};

export function memoryNamesText(kind: FactKind, names: string): string {
  const lead = memoryLeadText(kind);
  return lead.length === 0 ? names : `${lead} de ${names}`;
}

export function sentencesText(sentences: ReadonlyArray<string>): string {
  return sentences.flatMap((sentence) => (sentence.length === 0 ? [] : [`${sentence}.`])).join(' ');
}
