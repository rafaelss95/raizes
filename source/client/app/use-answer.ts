import { useEffect, useState } from 'react';
import { ignoreFailure } from '#source/client/controls/elements';

export function useAnswer<T>(ask: () => Promise<T | null>): LoadedAnswer<T> {
  const [answer, setAnswer] = useState<T | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let isWaiting = true;
    const load = async (): Promise<void> => {
      const loaded = await ask();
      if (isWaiting) {
        setAnswer(loaded);
      }
    };
    load().catch(ignoreFailure);
    return (): void => {
      isWaiting = false;
    };
  }, [ask, turn]);
  return {
    answer,
    askAgain: (): void => {
      setAnswer(null);
      setTurn((current) => current + 1);
    },
    setAnswer,
  };
}

type LoadedAnswer<T> = { answer: T | null; askAgain: () => void; setAnswer: (answer: T) => void };
