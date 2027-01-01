const BRANCH_PATH = 'M0 30C-22 29-44 22-66 9';
const LEAF_PATH = 'M0 0C3.500-4.600 10-5.200 16 0 10 5.200 3.500 4.600 0 0Z';
const leaves = [
  'translate(-66 9) rotate(-145) scale(.9)',
  'translate(-55 15) rotate(-88) scale(.95)',
  'translate(-52 17) rotate(165)',
  'translate(-38 23) rotate(-100) scale(1.1)',
  'translate(-33 25) rotate(158) scale(1.1)',
  'translate(-18 28) rotate(-112) scale(1.05)',
  'translate(-14 29) rotate(150) scale(.95)',
];

export function sprigHtml(drawing: string): string {
  const drawn = leaves.map((place) => `<path transform="${place}" d="${LEAF_PATH}"/>`).join('');
  const half = `<path class="sprig-branch" d="${BRANCH_PATH}"/>${drawn}`;
  return `<svg aria-hidden="true" class="sprig" viewBox="-86 -26 172 68">${half}<g transform="scale(-1 1)">${half}</g><g class="sprig-drawing" transform="translate(0 -3) scale(1.7)">${drawing}</g></svg>`;
}
