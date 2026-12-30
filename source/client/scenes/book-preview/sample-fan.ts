import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { findPerson } from '#source/client/family/family-store';

const RING_COUNT = 5;
const branchColors = ['#6f9bc8', '#5f9f72', '#d58a5c', '#b07ab2'];
const center = { x: 86, y: 176 };
const colors = { empty: 'rgb(51 36 15/.08)', gap: '#f1e3c2', root: '#33240f' };
const radii = { first: 16, ring: 12 };

export function drawSampleFan(sheet: Sheet, rootId: string): void {
  const { context } = sheet;
  Object.assign(context, { lineWidth: 0.7, strokeStyle: colors.gap });
  let ring = parentsOf([rootId]);
  for (let depth = 1; depth <= RING_COUNT; depth += 1) {
    const inner = radii.first + (depth - 1) * radii.ring;
    const angle = Math.PI / ring.length;
    for (const [index, id] of ring.entries()) {
      const start = Math.PI + index * angle;
      const branch = Math.floor((index / ring.length) * branchColors.length);
      context.beginPath();
      context.arc(center.x, center.y, inner + radii.ring, start, start + angle);
      context.arc(center.x, center.y, inner, start + angle, start, true);
      context.closePath();
      context.fillStyle = (id == null ? null : branchColors[branch]) ?? colors.empty;
      context.fill();
      context.stroke();
    }
    ring = parentsOf(ring);
  }
  context.beginPath();
  context.arc(center.x, center.y, radii.first - 1, Math.PI, Math.PI * 2);
  context.fillStyle = colors.root;
  context.fill();
}

function parentsOf(ids: ReadonlyArray<string | null>): ReadonlyArray<string | null> {
  return ids.flatMap((id) => {
    const person = findPerson(id);
    return [person?.father ?? null, person?.mother ?? null];
  });
}
