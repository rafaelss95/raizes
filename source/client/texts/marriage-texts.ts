import type { PhraseOptions } from '#source/client/stories/story-voice';
import { capitalized, listedText, spaced } from '#source/client/texts/stories-texts';

export function marriagePhrases(details: MarriageDetails): PhraseOptions {
  const { age, aside, occupation, partner, partnerAge, subject, when } = details;
  const place = placeEnding(details);
  const years = partnerAge == null ? '' : `, de ${partnerAge} anos`;
  if (occupation.length > 0) {
    const facts = [`era ${occupation}`, ageFacts(age), `se casou${place} com ${partner}${years}`];
    const told = listedText(facts.flat());
    return { name: 'marriedAtWork', texts: [`${capitalized(when)}, ${told}${aside}.`] };
  }
  const date = when.length === 0 ? '' : `, ${when}`;
  const start = when.length === 0 ? '' : `${when}, `;
  const unit = partnerAge == null ? ' anos' : '';
  const ownAge = age == null ? '' : ` ${capitalized(subject)} tinha ${age}${unit}.`;
  const verb = age == null ? 'Casou-se' : `Aos ${age} anos, casou-se`;
  return {
    name: 'married',
    texts: [
      `${capitalized(`${start}casou-se${place} com ${partner}${years}`)}${aside}.${ownAge}`,
      `O casamento com ${partner} foi${place}${date}${agesEnding(details)}${aside}.`,
      `${verb} com ${partner}${years}${years.length === 0 ? '' : ','}${place}${date}${aside}.`,
    ],
  };
}

export function settledText(details: MarriageDetails): string {
  const { age, occupation, partner, partnerAge, when, where } = details;
  const facts = [occupation.length === 0 ? [] : `era ${occupation}`, ageFacts(age)].flat();
  const unit = age == null ? ' anos' : '';
  const ofPartner = partnerAge == null ? '' : `, de ${partnerAge}${unit}`;
  const wedding = facts.length === 0 ? 'foi lá que se casou' : 'se casou';
  const told = capitalized(listedText([...facts, `${wedding} com ${partner}${ofPartner}`]));
  return `${capitalized(when)} já estava ${where}. ${told}.`;
}

function ageFacts(age: number | null): ReadonlyArray<string> {
  return age == null ? [] : [`tinha ${age} anos`];
}

function agesEnding({ age, partnerAge, partnerSubject, subject }: MarriageDetails): string {
  if (age == null) {
    return partnerAge == null ? '' : `, quando ${partnerSubject} tinha ${partnerAge} anos`;
  }
  const ofPartner = partnerAge == null ? '' : ` e ${partnerSubject}, ${partnerAge}`;
  return `, quando ${subject} tinha ${age} anos${ofPartner}`;
}

function placeEnding({ adverb, where }: MarriageDetails): string {
  return `${spaced(adverb.trim())}${spaced(where)}`;
}

type MarriageDetails = {
  adverb: string;
  age: number | null;
  aside: string;
  occupation: string;
  partner: string;
  partnerAge: number | null;
  partnerSubject: string;
  subject: string;
  when: string;
  where: string;
};
