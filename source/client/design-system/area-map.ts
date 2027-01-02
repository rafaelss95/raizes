import { useState } from 'react';
import { noop } from '#source/client/design-system/noop';

export class AreaMap {
  readonly #elements = new Map<string, HTMLElement>();
  readonly #markers = new Map<string, AreaMarker>();

  areaOf(name: string, base: string): ScreenArea {
    const area = this.screenAreaOf(name);
    const { x, y } = this.screenAreaOf(base);
    return { ...area, x: area.x - x, y: area.y - y };
  }

  mark(name: string): AreaMarker {
    const marker =
      this.#markers.get(name) ??
      ((element: HTMLElement | null): void => {
        if (element == null) {
          this.#elements.delete(name);
        } else {
          this.#elements.set(name, element);
        }
      });
    this.#markers.set(name, marker);
    return marker;
  }

  screenAreaOf(name: string): ScreenArea {
    const { height, left, top, width } = this.#elements.get(name)?.getBoundingClientRect() ?? {
      height: 0,
      left: 0,
      top: 0,
      width: 0,
    };
    return { height, width, x: left, y: top };
  }

  watch(name: string, onResize: () => void): () => void {
    const element = this.#elements.get(name);
    if (element == null) {
      return noop;
    }
    const observer = new ResizeObserver(onResize);
    observer.observe(element);
    return () => observer.unobserve(element);
  }
}

export function useAreaMap(): AreaMap {
  const [areas] = useState(() => new AreaMap());
  return areas;
}

export type AreaMarker = (element: HTMLElement | null) => void;

export type ScreenArea = { height: number; width: number; x: number; y: number };
