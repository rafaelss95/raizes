export function isExact({ from, to }: Period): boolean {
  return from === to;
}

export type Period = { from: number; to: number };
