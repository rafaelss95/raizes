import { showIn } from '#source/client/app/react-root';
import { Fireflies } from '#source/client/design-system/fireflies';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { elementOf } from '#source/client/page/dom';
import { isNight } from '#source/client/scenes/timeline/night';

const HOUR_CHECK_IN_MILLISECONDS = 60_000;
const flights = Array.from({ length: 16 }, (_empty, index) => flightOf(index));

export function startFireflies(): void {
  showIn(elementOf('fireflies', HTMLElement), <Fireflies flights={flights} />);
  showByHour();
  setInterval(showByHour, HOUR_CHECK_IN_MILLISECONDS);
}

function flightOf(index: number): Readonly<Record<string, string>> {
  const noise = (position: number): number => seededNoise(`firefly${index}`, position);
  const drift = (position: number): string => `${Math.round((noise(position) - 0.5) * 150)}px`;
  return {
    '--blink': `${(2.4 + noise(5) * 3.4).toFixed(1)}s`,
    '--drift-a': drift(1),
    '--drift-b': drift(2),
    '--drift-c': drift(3),
    '--drift-d': drift(4),
    '--flight': `${(15 + noise(7) * 13).toFixed(1)}s`,
    '--moment': `${(-noise(6) * 20).toFixed(1)}s`,
    '--position-x': `${Math.round(4 + noise(8) * 92)}%`,
    '--position-y': `${Math.round(8 + noise(9) * 80)}%`,
  };
}

function showByHour(): void {
  document.documentElement.classList.toggle('night', isNight(new Date()));
}
