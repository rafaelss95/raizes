export const treeInks = {
  fatherLeaves: leafInks('father'),
  groove: 'var(--ink-groove)',
  limb: 'var(--ink-limb)',
  motherLeaves: leafInks('mother'),
  neutralLeaves: leafInks('neutral'),
};
export const lineInks = { faint: 'var(--ink-line-faint)', line: 'var(--ink-line)' };

function leafInks(side: string): ReadonlyArray<string> {
  return ['middle', 'light', 'deep'].map((tone) => `var(--leaf-${side}-${tone})`);
}

export type InkPalette = typeof treeInks;

export type LineInks = typeof lineInks;
