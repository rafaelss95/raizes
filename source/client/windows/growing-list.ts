const AHEAD = '0px 0px 150% 0px';
const END_HTML = '<div data-list-end></div>';
const PAGE_LENGTH = 40;

export class GrowingList {
  readonly #afterGrowth: (() => void) | null;
  readonly #holder: () => HTMLElement;
  #observer: IntersectionObserver | null = null;
  readonly #scroller: () => HTMLElement;
  #waiting: ReadonlyArray<WaitingSection> = [];

  constructor(
    scroller: () => HTMLElement,
    holder = scroller,
    afterGrowth: (() => void) | null = null,
  ) {
    this.#afterGrowth = afterGrowth;
    this.#holder = holder;
    this.#scroller = scroller;
  }

  draw(sections: ReadonlyArray<ListSection>): void {
    this.#leaveEnd();
    this.#waiting = sections.flatMap(({ closing, opening, rows }) =>
      rows.length === 0 ? [] : [{ closing, isStarted: false, opening, rows }],
    );
    this.#holder().innerHTML = END_HTML;
    this.#grow(PAGE_LENGTH);
  }

  drawEverything(): void {
    this.#grow(Number.POSITIVE_INFINITY);
  }

  #drawPart(end: HTMLElement, most: number): number {
    const [section, ...others] = this.#waiting;
    if (section == null) {
      return 0;
    }
    const { closing, isStarted, opening, rows } = section;
    const shown = rows.slice(0, most);
    const html = shown.map((row) => row()).join('');
    if (isStarted) {
      const started = [...this.#holder().querySelectorAll('[data-rows]')].at(-1);
      started?.insertAdjacentHTML('beforeend', html);
    } else {
      end.insertAdjacentHTML('beforebegin', `${opening}${html}${closing}`);
    }
    const hidden = rows.slice(shown.length);
    this.#waiting =
      hidden.length === 0 ? others : [{ ...section, isStarted: true, rows: hidden }, ...others];
    return shown.length;
  }

  #end(): HTMLElement | null {
    return this.#holder().querySelector<HTMLElement>('[data-list-end]');
  }

  #grow(count: number): void {
    const end = this.#end();
    if (end == null) {
      return;
    }
    this.#leaveEnd();
    let missingCount = count;
    while (missingCount > 0 && this.#waiting.length > 0) {
      missingCount -= this.#drawPart(end, missingCount);
    }
    if (this.#waiting.length === 0) {
      end.remove();
    } else {
      this.#watch(end);
    }
  }

  #leaveEnd(): void {
    const end = this.#end();
    if (end != null) {
      this.#observer?.unobserve(end);
    }
  }

  #watch(end: HTMLElement): void {
    this.#observer ??= new IntersectionObserver(
      (appearances) => {
        if (appearances.some(({ isIntersecting }) => isIntersecting)) {
          this.#grow(PAGE_LENGTH);
          this.#afterGrowth?.();
        }
      },
      { root: this.#scroller(), rootMargin: AHEAD },
    );
    this.#observer.observe(end);
  }
}

export function plainSection(html: string): ListSection {
  return { closing: '', opening: '', rows: [(): string => html] };
}

export type ListSection = { closing: string; opening: string; rows: ReadonlyArray<() => string> };

type SectionProgress = { isStarted: boolean };

type WaitingSection = ListSection & SectionProgress;
