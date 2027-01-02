export const writtenPlaceTexts = {
  brazilianCity: (city: string, state: string): string => `${city}, ${state}, Brasil`,
  cityPattern: /^(?<city>\p{Lu}[^/]*)\/(?<state>[A-Z]{2})$/u,
  countryPattern: /^(?:Argentina|Bélgica|Espanha|França|Itália|Portugal)$/u,
  islandPattern: /^ilha (?=d[aeo] )/u,
  islandWord: 'Ilha ',
  startPattern: /^(?:em |hoje |natural d[aeo] |d[ao] )/iu,
} as const;
