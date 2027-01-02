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
  unknownDate: 'Data não identificada',
  unknownEnd: 'Não se sabe.',
} as const;

export function endLine(end: string): string {
  return `${marriageListTexts.end}: ${end.charAt(0).toLowerCase()}${end.slice(1)}`;
}

export function withYear(label: string, year: number | null, isProbable: boolean): string {
  const text = year == null ? label : `${label}, ${year}`;
  return year != null && isProbable ? `${text} (${marriageListTexts.probable})` : text;
}

export function withoutChildrenText(isChildless: boolean): string {
  return isChildless ? marriageListTexts.childless : marriageListTexts.unknownChildren;
}
