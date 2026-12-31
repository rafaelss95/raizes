import { seededNoise } from '#source/client/motion/seeded-noise';
import { isMotionReduced } from '#source/client/page/dom';

const LEAF_SVG =
  '<svg class="leaf-drawing" viewBox="0 -6 16 12" width="16" height="12" aria-hidden="true"><path d="M0 0C3.500-4.600 10-5.200 16 0 10 5.200 3.500 4.600 0 0Z"/></svg>';
const SHOWER_TIME = 6000;
const showerColors = ['var(--mother-side)', 'var(--father-side)', '#c9a24b'];

export function dropLeaves(target: Element, leafCount: number): void {
  if (isMotionReduced()) {
    return;
  }
  const shower = document.createElement('div');
  shower.className = 'leaf-shower';
  shower.dataset.part = 'leaf-shower';
  shower.innerHTML = [...Array.from({ length: leafCount }).keys()]
    .map(
      (index) =>
        `<span class="shower-leaf" style="left:${(seededNoise('x', index) * 100).toFixed(1)}%;color:${showerColors[index % showerColors.length]}">${LEAF_SVG}</span>`,
    )
    .join('');
  target.append(shower);
  const height = target.clientHeight;
  for (const [index, leaf] of [...shower.children].entries()) {
    dropLeaf(leaf, index, height);
  }
  setTimeout(() => {
    shower.remove();
  }, SHOWER_TIME);
}

export function startFallingLeaves(viewport: Element): void {
  const background = document.createElement('div');
  background.className = 'falling-leaves';
  background.dataset.element = 'falling-leaves';
  background.innerHTML = [...Array.from({ length: 9 }).keys()]
    .map((index) => {
      const delay = (-seededNoise('leaf', index) * 22).toFixed(1);
      const drift = Math.round((seededNoise('drift', index) - 0.5) * 180);
      const duration = (15 + seededNoise('duration', index) * 11).toFixed(1);
      const side = index % 2 === 0 ? 'father' : 'mother';
      return `<span class="falling-leaf" style="--delay:${delay}s;--drift:${drift}px;--duration:${duration}s;--left:${4 + index * 11}%;color:var(--monogram-${side})">${LEAF_SVG}</span>`;
    })
    .join('');
  viewport.prepend(background);
}

function dropLeaf(leaf: Element, index: number, height: number): void {
  const drift = (seededNoise('side', index) - 0.5) * 160;
  const angle = 240 + seededNoise('spin', index) * 520;
  leaf.animate(
    [
      { opacity: 0, transform: 'translate(0, -30px) rotate(0)' },
      { offset: 0.12, opacity: 1 },
      { offset: 0.75, opacity: 1 },
      { opacity: 0, transform: `translate(${drift}px, ${height}px) rotate(${angle}deg)` },
    ],
    {
      delay: seededNoise('start', index) * 1500,
      duration: 2600 + seededNoise('duration', index) * 1600,
      easing: 'cubic-bezier(.3,.1,.6,1)',
      fill: 'both',
    },
  );
}
