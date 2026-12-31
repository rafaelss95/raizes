import { seededNoise } from '#source/client/motion/seeded-noise';

const HOUR_CHECK_IN_MILLISECONDS = 60_000;

export function isNight(moment: Date): boolean {
  const hour = moment.getHours();
  return hour >= 18 || hour < 5;
}

export function startFireflies(viewport: Element): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'fireflies';
  backdrop.dataset.element = 'fireflies';
  backdrop.innerHTML = Array.from({ length: 16 }, (_empty, index) => fireflyHtml(index)).join('');
  viewport.prepend(backdrop);
  showByHour();
  setInterval(showByHour, HOUR_CHECK_IN_MILLISECONDS);
}

function fireflyHtml(index: number): string {
  const noise = (position: number): number => seededNoise(`firefly${index}`, position);
  const drift = (position: number): string => `${Math.round((noise(position) - 0.5) * 150)}px`;
  const styles = [
    `--drift-a:${drift(1)}`,
    `--drift-b:${drift(2)}`,
    `--drift-c:${drift(3)}`,
    `--drift-d:${drift(4)}`,
    `--blink:${(2.4 + noise(5) * 3.4).toFixed(1)}s`,
    `--moment:${(-noise(6) * 20).toFixed(1)}s`,
    `--flight:${(15 + noise(7) * 13).toFixed(1)}s`,
    `--position-x:${Math.round(4 + noise(8) * 92)}%`,
    `--position-y:${Math.round(8 + noise(9) * 80)}%`,
  ];
  return `<span class="firefly" style="${styles.join(';')}"><i class="firefly-light"></i></span>`;
}

function showByHour(): void {
  document.documentElement.classList.toggle('night', isNight(new Date()));
}
