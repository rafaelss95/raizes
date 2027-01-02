import { seededNoise } from '#source/client/motion/seeded-noise';

const LEAF_SVG =
  '<svg class="leaf-drawing" viewBox="0 -6 16 12" width="16" height="12" aria-hidden="true"><path d="M0 0C3.500-4.600 10-5.200 16 0 10 5.200 3.500 4.600 0 0Z"/></svg>';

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
