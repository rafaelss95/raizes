const APPROXIMATE_PATTERN = /(?:por volta de|~)\s*$/iu;
const BEFORE_PATTERN = /antes de\s*$/iu;
export const lifeCopy = {
  moment: (before: string, date: string): string => {
    if (APPROXIMATE_PATTERN.test(before)) {
      return `por volta de ${date}`;
    }
    return BEFORE_PATTERN.test(before) ? `antes de ${date}` : date;
  },
  ofChild: (label: string, name: string): string => `${label} de ${name}`,
};
