import { least } from '#source/domain/extremes';

enum SpeedPart {
  DRAG = 'drag',
  OPEN = 'open',
  PARTS = 'parts',
  PINCH = 'pinch',
  THEME = 'theme',
}

const speedLimits = [
  { id: SpeedPart.PARTS, most: 12, name: 'Page parts for each card of the open tree', unit: '' },
  { id: SpeedPart.OPEN, most: 5000, name: 'Opening every limb', unit: ' ms' },
  { id: SpeedPart.DRAG, most: 90, name: 'A frame while the open tree is dragged', unit: ' ms' },
  { id: SpeedPart.PINCH, most: 120, name: 'A frame while the open tree is zoomed', unit: ' ms' },
  { id: SpeedPart.THEME, most: 1800, name: 'Longest frame of the change of theme', unit: ' ms' },
] as const;

export function speedReport(rounds: ReadonlyArray<SpeedRound>): SpeedReport {
  const lines: string[] = [];
  const problems: string[] = [];
  for (const { id, most, name, unit } of speedLimits) {
    const best = Math.round(least(rounds.map((round) => round[id])));
    const line = `${name}: ${best}${unit}, limit ${most}${unit}`;
    lines.push(line);
    if (best > most) {
      problems.push(`${line}. The site got slower`);
    }
  }
  return { lines, problems };
}

export type SpeedReport = { lines: ReadonlyArray<string>; problems: ReadonlyArray<string> };

export type SpeedRound = Record<SpeedPart, number>;
