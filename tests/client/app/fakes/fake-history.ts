import { vi } from 'vitest';
import { fireOnWindow } from '#tests/client/controls/fakes/controls-page';

const SITE_ADDRESS = 'https://tree.example.test/';

export class FakeHistory {
  readonly go = vi.fn<(step: number) => void>((step) => {
    requestAnimationFrame(() => {
      this.#move(step);
    });
  });
  readonly pushState = vi.fn<ChangeHistory>((state, _title, address) => {
    this.#place += 1;
    this.#entries.splice(this.#place, this.#entries.length, { address: newUrl(address), state });
  });
  readonly replaceState = vi.fn<ChangeHistory>((state, _title, address) => {
    this.#entries[this.#place] = { address: newUrl(address), state };
  });
  readonly #entries: HistoryEntry[];
  #place = 0;

  constructor(search: string) {
    this.#entries = [{ address: newUrl(search), state: null }];
  }

  get address(): URL {
    return this.#entries[this.#place]?.address ?? newUrl('');
  }

  get length(): number {
    return this.#entries.length;
  }

  get state(): unknown {
    return this.#entries[this.#place]?.state;
  }

  #move(step: number): void {
    this.#place += step;
    fireOnWindow('popstate', { state: this.state });
  }
}

export function showAddress(search: string, hostname = 'localhost'): FakeHistory {
  const history = new FakeHistory(search);
  vi.stubGlobal('history', history);
  vi.stubGlobal('location', {
    hostname,
    origin: newUrl('').origin,
    pathname: '/',
    get search(): string {
      return history.address.search;
    },
  });
  return history;
}

function newUrl(search: string): URL {
  return new URL(search, SITE_ADDRESS);
}

type ChangeHistory = (state: unknown, title: string, address: string) => void;

type HistoryEntry = { address: URL; state: unknown };
