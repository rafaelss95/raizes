const TIGHTNESS = 8.5;

export function springState(
  { duration, goal, start, velocity }: Spring,
  elapsed: number,
): SpringState {
  if (elapsed >= duration) {
    return { value: goal, velocity: 0 };
  }
  const pull = TIGHTNESS / duration;
  const distance = start - goal;
  const push = velocity + pull * distance;
  const fade = Math.exp(-pull * elapsed);
  return {
    value: goal + (distance + push * elapsed) * fade,
    velocity: (push - pull * (distance + push * elapsed)) * fade,
  };
}

export type Spring = { duration: number; goal: number; start: number; velocity: number };

export type SpringState = { value: number; velocity: number };
