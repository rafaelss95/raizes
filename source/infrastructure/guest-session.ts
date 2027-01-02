export const GUEST_SESSION_IN_HOURS = 2;
const HOUR_IN_MILLISECONDS = 3_600_000;
const SECOND_IN_MILLISECONDS = 1000;

export function guestSessionEnd(signedInAt: number): number {
  return signedInAt + GUEST_SESSION_IN_HOURS * HOUR_IN_MILLISECONDS;
}

export function guestSessionSeconds(signedInAt: number): number {
  const left = guestSessionEnd(signedInAt) - Date.now();
  return Math.max(0, Math.ceil(left / SECOND_IN_MILLISECONDS));
}
