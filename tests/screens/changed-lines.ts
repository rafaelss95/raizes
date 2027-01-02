const LARGEST_COUNT = 30;

export function changedLines(before: string, after: string): ReadonlyArray<string> {
  const oldLines = before.split('\n');
  const newLines = after.split('\n');
  const oldSet = new Set(oldLines);
  const newSet = new Set(newLines);
  return [
    oldLines.flatMap((line) => (newSet.has(line) ? [] : [`- ${line}`])),
    newLines.flatMap((line) => (oldSet.has(line) ? [] : [`+ ${line}`])),
  ]
    .flat()
    .slice(0, LARGEST_COUNT);
}
