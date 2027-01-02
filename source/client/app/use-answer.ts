import { useEffect, useState } from 'react';
import { ignoreFailure } from '#source/client/controls/elements';

export function useAnswer<T>(ask: Ask<T>): LoadedAnswer<T> {
  const [loaded, setLoaded] = useState<AnswerOf<T>>({ answer: null, ask });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let isWaiting = true;
    const load = async (): Promise<void> => {
      const answer = await ask();
      if (isWaiting) {
        setLoaded({ answer, ask });
      }
    };
    load().catch(ignoreFailure);
    return (): void => {
      isWaiting = false;
    };
  }, [ask, turn]);
  return {
    answer: loaded.ask === ask ? loaded.answer : null,
    askAgain: (): void => {
      setLoaded({ answer: null, ask });
      setTurn((current) => current + 1);
    },
    setAnswer: (answer): void => setLoaded({ answer, ask }),
  };
}

type AnswerOf<T> = { answer: T | null; ask: Ask<T> };

type Ask<T> = () => Promise<T | null>;

type LoadedAnswer<T> = { answer: T | null; askAgain: () => void; setAnswer: (answer: T) => void };
