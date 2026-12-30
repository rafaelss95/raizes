const SECOND_IN_MILLISECONDS = 1000;
const SPARE_IN_MILLISECONDS = 1000;

export function watchSessionEnd(sessionSeconds: number | null): void {
  if (sessionSeconds == null) {
    return;
  }
  const wait = sessionSeconds * SECOND_IN_MILLISECONDS + SPARE_IN_MILLISECONDS;
  const end = Date.now() + wait;
  setTimeout(askServer, wait);
  document.addEventListener('visibilitychange', () => {
    if (Date.now() >= end) {
      askServer();
    }
  });
}

function askServer(): void {
  location.reload();
}
