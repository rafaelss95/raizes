export function greatest(numbers: ReadonlyArray<number>): number {
  let best = -Infinity;
  for (const number of numbers) {
    best = Math.max(best, number);
  }
  return best;
}

export function least(numbers: ReadonlyArray<number>): number {
  let best = Infinity;
  for (const number of numbers) {
    best = Math.min(best, number);
  }
  return best;
}
