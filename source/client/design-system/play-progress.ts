import { animate } from 'motion/react';

export function playProgress({ delay = 0, duration, onProgress }: Progress): () => void {
  const playing = new AbortController();
  const animation = animate(0, 1, {
    delay,
    duration,
    ease: 'linear',
    onUpdate: (progress) => {
      if (!playing.signal.aborted) {
        onProgress(progress);
      }
    },
  });
  return (): void => {
    playing.abort();
    animation.stop();
  };
}

type Progress = { delay?: number; duration: number; onProgress: (progress: number) => void };
