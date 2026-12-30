import { shortPlaceText } from '#source/client/texts/place-texts';

const countWords = ['', '', 'dois', 'três', 'quatro', 'cinco'];
export const marriageListTexts = {
  childless: 'nenhum',
  children: 'Filhos',
  end: 'Como terminou',
  endedByDeath: (name: string, date: string): string => `Com a morte de ${name}, em ${date}.`,
  endedBySeparation: 'Em separação.',
  order: (order: number): string => `${order}º casamento`,
  otherChildren: 'Também nos documentos',
  probable: 'provável',
  union: 'União',
  unknownChildren: 'nenhum conhecido',
  unknownDate: 'Data não informada',
  unknownEnd: 'Não se sabe.',
} as const;

export function endLine(end: string): string {
  return `${marriageListTexts.end}: ${end.charAt(0).toLowerCase()}${end.slice(1)}`;
}

export function marriageText(marriage: WrittenMarriage): string {
  const { children, end, isChildless, name, note, otherChildren, partnerWord, places, text } =
    marriage;
  const written = text.length === 0 ? marriageListTexts.unknownDate : text;
  const missing = places.map(({ place }) => shortPlaceText(place));
  const untold = missing.filter((place) => !written.includes(place));
  const born = [children, otherChildren].flat().filter((each) => each.length > 0);
  const told = born.length === 0 ? withoutChildrenText(isChildless) : born.join('; ');
  return [
    `${name}${partnerWord == null ? '' : ` (${partnerWord.toLowerCase()})`}.`,
    `${[written, ...untold].join(', ')}.`,
    end == null ? [] : endLine(end),
    note ?? [],
    `${marriageListTexts.children}: ${told}.`,
  ]
    .flat()
    .join(' ');
}

export function otherMarriagesText(name: string, marriages: ReadonlyArray<string>): string {
  const count = countWords[marriages.length] ?? String(marriages.length);
  const start = marriages.length === 1 ? 'outro casamento' : `outros ${count} casamentos`;
  return `${name} teve ${start}: ${marriages.join('; ')}.`;
}

export function otherMarriageText(name: string, when: string, isProbable: boolean): string {
  const date = when.length === 0 ? '' : `, ${when}`;
  return `com ${name}${date}${isProbable ? ` (${marriageListTexts.probable})` : ''}`;
}

export function unionsText(name: string, unions: ReadonlyArray<string>): string {
  const start = unions.length === 1 ? 'uma união' : 'mais de uma união';
  return `${name} teve ${start}, sem casamento: ${unions.join('; ')}.`;
}

export function withYear(label: string, year: number | null, isProbable: boolean): string {
  const text = year == null ? label : `${label}, ${year}`;
  return year != null && isProbable ? `${text} (${marriageListTexts.probable})` : text;
}

export function withoutChildrenText(isChildless: boolean): string {
  return isChildless ? marriageListTexts.childless : marriageListTexts.unknownChildren;
}

type WrittenMarriage = {
  children: string;
  end: string | null;
  isChildless: boolean;
  name: string;
  note: string | null;
  otherChildren: ReadonlyArray<string>;
  partnerWord: string | null;
  places: ReadonlyArray<WrittenPlace>;
  text: string;
};

type WrittenPlace = { place: string };
