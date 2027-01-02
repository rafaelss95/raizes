export const DELAY_IN_MILLISECONDS = 50;
const travel = { delay: DELAY_IN_MILLISECONDS, duration: 800, isLifted: true, layer: null };
export const atStart = { ...travel, place: { scale: 1, turn: 0, x: 0, y: 0 } };
export const farAway = { ...travel, place: { scale: 1, turn: 0, x: 100, y: 0 } };
