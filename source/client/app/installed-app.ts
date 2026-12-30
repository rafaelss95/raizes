export const APP_QUERY = '(display-mode: standalone)';

export function isInstalledApp(): boolean {
  return matchMedia(APP_QUERY).matches;
}
