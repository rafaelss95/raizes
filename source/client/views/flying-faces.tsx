import { Fragment } from 'react';
import type { Face, Faces } from '#source/client/views/faces';
import { showIn } from '#source/client/app/react-root';
import { linearEasing } from '#source/client/design-system/easing';
import { playMotion } from '#source/client/design-system/element-motion';
import { elementOf } from '#source/client/page/dom';
import { HALF } from '#source/client/views/center';
import { captureFaces } from '#source/client/views/faces';
import { isFanView } from '#source/client/views/shown-view';
import { viewDrawings } from '#source/client/views/view-drawings';

const FACE_PIXELS = 40;
const LARGEST_FACE_PIXELS = 110;
const MAXIMUM_FACES = 45;
const REVEAL_SHARE = 0.78;
const drawn = { flightCount: 0 };
const flight = { delay: 9, duration: 900, extra: 190, maximumDelay: 160 };

export function flyFaces(before: Faces): number {
  const drawings = viewDrawings();
  if (drawings == null || before.size === 0) {
    return 0;
  }
  const flights = [...captureFaces()].flatMap(([id, arrival]) => {
    const departure = before.get(id);
    return departure == null ? [] : [{ arrival, departure, id }];
  });
  const shown = flights.slice(0, MAXIMUM_FACES);
  const layer = elementOf('ghosts', HTMLElement);
  drawn.flightCount += 1;
  const { flightCount } = drawn;
  const looks = shown.map(({ arrival, departure, id }, index) => ({
    arrival: placeOf(arrival),
    delay: delayOf(index),
    departure: placeOf(departure),
    duration: flight.duration,
    id,
  }));
  showIn(layer, <Fragment key={flightCount}>{drawings.faces(looks)}</Fragment>);
  if (!isFanView()) {
    for (const [index, { arrival }] of shown.entries()) {
      revealOnArrival(arrival, delayOf(index));
    }
  }
  setTimeout(() => {
    if (drawn.flightCount === flightCount) {
      showIn(layer, null);
    }
  }, flight.duration + flight.extra);
  return shown.length;
}

function delayOf(index: number): number {
  return Math.min(index * flight.delay, flight.maximumDelay);
}

function placeOf({ diameter, x, y }: Face): string {
  const half = FACE_PIXELS * HALF;
  const scale = Math.min(diameter, LARGEST_FACE_PIXELS) / FACE_PIXELS;
  return `translate(${x - half}px, ${y - half}px) scale(${scale})`;
}

function revealOnArrival({ element }: Face, delay: number): void {
  const duration = flight.duration + delay;
  const offset = (delay + flight.duration * REVEAL_SHARE) / duration;
  const opacityTimes = [0, offset, 1];
  playMotion(element, { opacity: [0, 0, 1] }, { curve: linearEasing, duration, opacityTimes });
}
