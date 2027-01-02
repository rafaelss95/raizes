import {
  endLine,
  marriageListTexts,
  withoutChildrenText,
} from '#source/client/texts/marriage-list-texts';

const countWords = ['', '', 'dois', 'três', 'quatro', 'cinco'];

export function marriageText(marriage: WrittenMarriage): string {
  const { children, end, isChildless, name, note, otherChildren, partnerWord, wedding } = marriage;
  const born = [children, otherChildren].flat().filter((each) => each.length > 0);
  const told = born.length === 0 ? withoutChildrenText(isChildless) : born.join('; ');
  return [
    `${name}${partnerWord == null ? '' : ` (${partnerWord})`}.`,
    `${wedding}.`,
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

type WrittenMarriage = {
  children: string;
  end: string | null;
  isChildless: boolean;
  name: string;
  note: string | null;
  otherChildren: ReadonlyArray<string>;
  partnerWord: string | null;
  wedding: string;
};
