import { callApi } from '#source/client/app/api-client';
import { ignoreFailure } from '#source/client/controls/elements';
import { ACCESS_PATH } from '#source/infrastructure/wire-format';

const BEAT_INTERVAL_IN_MILLISECONDS = 300_000;
const last = { beatAt: 0 };

export function startPresence(): void {
  last.beatAt = Date.now();
  setInterval(beat, BEAT_INTERVAL_IN_MILLISECONDS);
  document.addEventListener('visibilitychange', () => {
    if (Date.now() - last.beatAt >= BEAT_INTERVAL_IN_MILLISECONDS) {
      beat();
    }
  });
}

function beat(): void {
  if (document.hidden) {
    return;
  }
  last.beatAt = Date.now();
  callApi(ACCESS_PATH).catch(ignoreFailure);
}
