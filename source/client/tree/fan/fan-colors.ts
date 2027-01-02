const inks = {
  dark: { ink: '#e6edf3', reversed: '#10141a' },
  light: { ink: '#1f2328', reversed: '#fff' },
};
export const lightFanColors = {
  grandparents: ['#3c6ea5', '#2f7d4f', '#b5562f', '#8a4b86'],
  parents: ['#356f78', '#a0504a'],
};
const palettes = {
  dark: {
    grandparents: ['#6f9fd0', '#67b184', '#dd8a63', '#bd85b9'],
    parents: ['#6aa9b0', '#d1857f'],
  },
  light: lightFanColors,
};
const ringOpacities = [1, 0.95, 0.88, 0.74, 0.56, 0.42, 0.34];

export function grandparentColor(index: number): string {
  return themed(palettes).grandparents[index] ?? '';
}

export function parentColor(index: number): string {
  return themed(palettes).parents[index] ?? '';
}

export function ringOpacity(ring: number): number {
  return ringOpacities[ring] ?? 0;
}

export function textColor(opacity: number): string {
  const { ink, reversed } = themed(inks);
  return opacity < 0.7 ? ink : reversed;
}

function themed<T>({ dark, light }: Themed<T>): T {
  return document.documentElement.dataset.theme === 'dark' ? dark : light;
}

type Themed<T> = { dark: T; light: T };
