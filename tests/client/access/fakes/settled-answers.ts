import { pendingAnswerCount } from '#tests/client/access/fakes/served-worker';

const TURN_COUNT = 10;

export async function settledAnswers(): Promise<void> {
  let quietTurnCount = 0;
  while (quietTurnCount < TURN_COUNT) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    quietTurnCount = pendingAnswerCount() === 0 ? quietTurnCount + 1 : 0;
  }
}
