const listening: Listening = { tell: null };

export function listenToFailures(tell: FailureListener): void {
  listening.tell = tell;
}

export function tellFailure(failure: unknown): void {
  listening.tell?.(failure);
}

type FailureListener = (failure: unknown) => void;

type Listening = { tell: FailureListener | null };
