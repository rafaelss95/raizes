export enum SceneSide {
  FATHER = 'father',
  MOTHER = 'mother',
  ROOT = 'root',
}
export const nightColors = {
  father: '#a6cdb2',
  light: '#f3cf86',
  limb: [150, 118, 88],
  litLimb: [236, 200, 140],
  mother: '#e6b58c',
  night: '#14241e',
  root: '#f4ead6',
} as const;
export const leafColors = {
  [SceneSide.FATHER]: ['#8fb99b', '#6f9d7e', '#b3d3b4'],
  [SceneSide.MOTHER]: ['#d9b47c', '#c59a5c', '#e9cd9c'],
  [SceneSide.ROOT]: ['#b9c39a', '#9cab80', '#d3d9b4'],
} as const satisfies Record<SceneSide, ReadonlyArray<string>>;
export const sideColors = {
  [SceneSide.FATHER]: nightColors.father,
  [SceneSide.MOTHER]: nightColors.mother,
  [SceneSide.ROOT]: nightColors.root,
} as const satisfies Record<SceneSide, string>;

export function limbColor(litness: number): string {
  const channels = nightColors.limb.map((channel, index) =>
    Math.round(channel + ((nightColors.litLimb[index] ?? channel) - channel) * litness),
  );
  return `rgb(${channels.join(',')})`;
}
