const ACCENT_PATTERN = /[\u0300-\u0302]/gu;
const swaps = [
  { newPattern: /(?<=[aeiou])s(?=[aeiou])/giu, oldLetters: 'z' },
  { newPattern: /(?<=[aeiou])z(?=[aeiou])/giu, oldLetters: 's' },
  { newPattern: /(?<=[a-z])f(?=[aeiou])/giu, oldLetters: 'ph' },
  { newPattern: /(?<=[aeiou])i(?=s)/giu, oldLetters: 'y' },
  { newPattern: /(?<=[aeiou])n(?=a\b)/giu, oldLetters: 'nn' },
  { newPattern: /(?<=[aeiou])l(?=[aeo]\b)/giu, oldLetters: 'll' },
] as const;

export function oldSpellings(name: string): ReadonlyArray<string> {
  const plain = withoutAccents(name);
  const variants = swaps.map(({ newPattern, oldLetters }) =>
    plain.replaceAll(newPattern, oldLetters),
  );
  return [plain, ...variants].filter((variant) => variant !== name);
}

function withoutAccents(name: string): string {
  return name.normalize('NFD').replaceAll(ACCENT_PATTERN, '').normalize('NFC');
}
