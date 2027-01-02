const iconShapes = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  clip: '<path d="M20 11.500l-8.300 8.300a5 5 0 0 1-7-7l8.800-8.800a3.300 3.300 0 0 1 4.700 4.700l-8.800 8.700a1.600 1.600 0 0 1-2.300-2.300l8-8"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  forward: '<path d="M9 5l7 7-7 7"/>',
  pencil: '<path d="M4 20l1.100-4.300L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.300 18.900z"/>',
} as const;

export function drawingHtml(shape: string, { className, size, width }: IconLook): string {
  const classAttribute = className == null ? '' : ` class="${className}"`;
  return `<svg aria-hidden="true"${classAttribute} fill="none" height="${size}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}" viewBox="0 0 24 24" width="${size}">${shape}</svg>`;
}

export function iconHtml(name: IconName, look: Partial<IconLook> = {}): string {
  return drawingHtml(iconShapes[name], { ...usualLooks[name], ...look });
}

export function iconShape(name: IconName): string {
  return iconShapes[name];
}

const usualLooks = {
  back: { size: 20, width: 2 },
  clip: { size: 15, width: 1.8 },
  close: { size: 18, width: 2 },
  forward: { size: 18, width: 2 },
  pencil: { size: 18, width: 1.8 },
} satisfies Record<IconName, IconLook>;

type IconLook = { className?: string; size: number; width: number };

type IconName = keyof typeof iconShapes;
