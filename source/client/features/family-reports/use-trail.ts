import { useState } from 'react';
import { showWindow, WindowName } from '#source/client/app/open-windows';

export function useTrail(value: string): ReportTrail {
  const [trail, setTrail] = useState<Trail>({ previous: [], value });
  const previous = trail.value === value ? trail.previous : [];
  const last = previous.at(-1);
  const show = (next: Trail): void => {
    setTrail(next);
    showWindow(WindowName.REPORT, next.value);
  };
  return {
    back: last == null ? null : (): void => show({ previous: previous.slice(0, -1), value: last }),
    follow: (next) => show({ previous: [...previous, value], value: next }),
  };
}

type ReportTrail = { back: (() => void) | null; follow: (value: string) => void };

type Trail = { previous: ReadonlyArray<string>; value: string };
