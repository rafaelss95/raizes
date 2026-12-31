import type { Face, Faces } from '#source/client/views/faces';
import { familySideColor } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { photoHtml } from '#source/client/photos/person-photos';
import { HALF } from '#source/client/views/center';
import { captureFaces } from '#source/client/views/faces';
import { isFanView } from '#source/client/views/shown-view';

const FACE_PIXELS = 40;
const LARGEST_FACE_PIXELS = 110;
const MAXIMUM_FACES = 45;
const REVEAL_SHARE = 0.78;
const flight = { delay: 9, duration: 900, extra: 190, maximumDelay: 160 };

export function flyFaces(before: Faces): number {
  if (before.size === 0) {
    return 0;
  }
  const layer = document.createElement('div');
  layer.className = 'ghosts';
  layer.dataset.part = 'ghosts';
  const flights = [...captureFaces()].flatMap(([id, arrival]) => {
    const departure = before.get(id);
    return departure == null ? [] : [{ arrival, departure, id }];
  });
  const shown = flights.slice(0, MAXIMUM_FACES);
  for (const [index, { arrival, departure, id }] of shown.entries()) {
    const delay = Math.min(index * flight.delay, flight.maximumDelay);
    const ghost = ghostOf(id);
    layer.append(ghost);
    ghost.animate(
      [
        { easing: 'cubic-bezier(.6,0,.12,1)', opacity: 1, transform: placeOf(departure) },
        { offset: 0.8, opacity: 1, transform: placeOf(arrival) },
        { opacity: 0, transform: placeOf(arrival) },
      ],
      { delay, duration: flight.duration, fill: 'both' },
    );
    if (!isFanView()) {
      revealOnArrival(arrival, delay);
    }
  }
  document.body.append(layer);
  setTimeout(() => {
    layer.remove();
  }, flight.duration + flight.extra);
  return shown.length;
}

function ghostOf(id: string): HTMLElement {
  const ghost = document.createElement('span');
  ghost.className = 'ghost';
  ghost.dataset.part = 'ghost';
  ghost.innerHTML = `${escapedHtml(initials(personOf(id).name))}${photoHtml(id)}`;
  ghost.style.setProperty('--color', familySideColor(id));
  return ghost;
}

function placeOf({ diameter, x, y }: Face): string {
  const half = FACE_PIXELS * HALF;
  const scale = Math.min(diameter, LARGEST_FACE_PIXELS) / FACE_PIXELS;
  return `translate(${x - half}px, ${y - half}px) scale(${scale})`;
}

function revealOnArrival({ element }: Face, delay: number): void {
  const duration = flight.duration + delay;
  const offset = (delay + flight.duration * REVEAL_SHARE) / duration;
  element.animate([{ opacity: 0 }, { offset, opacity: 0 }, { opacity: 1 }], { duration });
}
