export class Countdown {
  #timer: ReturnType<typeof setTimeout> | undefined;

  restart(action: () => void, delayInMilliseconds: number): void {
    this.stop();
    this.#timer = setTimeout(action, delayInMilliseconds);
  }

  stop(): void {
    clearTimeout(this.#timer);
  }
}
