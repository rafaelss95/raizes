export enum ExportScreen {
  FILE = 'file',
  HOME = '',
  IMAGE = 'image',
  PRINT = 'print',
}

const familyScreens = new Set<ExportScreen>([ExportScreen.FILE, ExportScreen.PRINT]);

export function exportScreenOrNull(value: string): ExportScreen | null {
  return Object.values(ExportScreen).find((screen: string) => screen === value) ?? null;
}

export function isFamilyScreen(screen: ExportScreen): boolean {
  return familyScreens.has(screen);
}
