import { iconPaths } from '#source/client/design-system/icon-paths';

const usualLooks = {
  back: { size: 20, width: 2 },
  clip: { size: 15, width: 1.8 },
  close: { size: 18, width: 2 },
  device: { size: 24, width: 1.7 },
  down: { size: 16, width: 2.2 },
  forward: { size: 18, width: 2 },
  lock: { size: 13, width: 2 },
  moon: { size: 24, width: 1.7 },
  pencil: { size: 18, width: 1.8 },
  people: { size: 22, width: 1.8 },
  search: { size: 19, width: 1.8 },
  sun: { size: 24, width: 1.7 },
  up: { size: 16, width: 2.2 },
} satisfies Record<IconName, IconLook>;

export function drawingHtml(shape: string, { className, size, width }: IconLook): string {
  const classAttribute = className == null ? '' : ` class="${className}"`;
  return `<svg aria-hidden="true"${classAttribute} fill="none" height="${size}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}" viewBox="0 0 24 24" width="${size}">${shape}</svg>`;
}

export function iconHtml(name: IconName, look: Partial<IconLook> = {}): string {
  return drawingHtml(iconShape(name), { ...usualLooks[name], ...look });
}

export function iconShape(name: IconName): string {
  return `<path d="${iconPaths[name]}"/>`;
}

type IconLook = { className?: string; size: number; width: number };

type IconName = keyof typeof iconPaths;
