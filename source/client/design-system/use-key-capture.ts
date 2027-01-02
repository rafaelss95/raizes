import { useEffect, useEffectEvent } from 'react';

export function useKeyCapture(onKey: (event: KeyboardEvent) => void): void {
  const answerKey = useEffectEvent(onKey);
  useEffect(() => {
    const listening = new AbortController();
    const options = { capture: true, signal: listening.signal };
    document.addEventListener('keydown', (event) => answerKey(event), options);
    return (): void => listening.abort();
  }, []);
}
