const touch: TouchedTree = { tree: null };

export function holdTree(): void {
  touch.tree?.hold();
}

export function personInTree(target: Element, x: number, y: number): string | null {
  return touch.tree?.personAt(target, x, y) ?? null;
}

export function registerTreeTouch(tree: TreeTouch): void {
  touch.tree = tree;
}

type TouchedTree = { tree: TreeTouch | null };

export type TreeTouch = {
  hold: () => void;
  personAt: (target: Element, x: number, y: number) => string | null;
};
