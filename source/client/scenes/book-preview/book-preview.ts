import type { BookPose } from '#source/client/scenes/book-film/book-volume';
import type { SamplePages } from '#source/client/scenes/book-preview/sample-pages';
import type { ScreenSize } from '#source/client/scenes/camera/camera';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { isMotionReduced } from '#source/client/page/dom';
import { poseAt } from '#source/client/scenes/book-film/book-film';
import { drawBook, drawLeaf, drawTabs } from '#source/client/scenes/book-film/book-volume';
import { brandTree } from '#source/client/scenes/book-film/brand-tree';
import { CoverFace } from '#source/client/scenes/book-film/cover-face';
import { mix } from '#source/client/scenes/book-film/sheets';
import { samplePages } from '#source/client/scenes/book-preview/sample-pages';
import { BookPart } from '#source/client/scenes/book/book-types';
import { canvasSize, drawingScale, sizedFrame } from '#source/client/scenes/camera/canvas-frame';

const LONGEST_FRAME = 0.05;
const SHARPNESS = 3;
const seconds = { cover: 0.9, leaf: 0.75, tab: 0.3 };
const tabColors = {
  [BookPart.DOCUMENTS]: '#9c4632',
  [BookPart.INDEX]: '#40708f',
  [BookPart.PEOPLE]: '#c08a30',
  [BookPart.STORIES]: '#75558a',
  [BookPart.TREE]: '#3f7d55',
} satisfies Record<BookPart, string>;
const partOrder = [
  BookPart.TREE,
  BookPart.STORIES,
  BookPart.PEOPLE,
  BookPart.DOCUMENTS,
  BookPart.INDEX,
];

export class BookPreview {
  readonly #canvas: HTMLCanvasElement;
  #chosen: ReadonlySet<BookPart> = new Set();
  readonly #cover: CoverFace;
  readonly #fontFamily: string;
  #lastFrame: number | null = null;
  #openness = 0;
  readonly #pages = new Map<BookPart, SamplePages>();
  #request: number | null = null;
  readonly #rootId: string;
  readonly #scale = drawingScale(SHARPNESS);
  #shown: BookPart = BookPart.TREE;
  readonly #tabs = new Map<BookPart, number>();
  #target: BookPart | null = null;
  #turn: PageTurn | null = null;

  constructor(canvas: HTMLCanvasElement, { rootId, titleLines }: PreviewLook) {
    const { fontFamily } = getComputedStyle(canvas);
    this.#canvas = canvas;
    this.#fontFamily = fontFamily;
    this.#rootId = rootId;
    this.#cover = new CoverFace({ fontFamily, scale: this.#scale, titleLines }, brandTree());
    this.#cover.draw(0);
    this.#draw();
  }

  show(parts: ReadonlySet<BookPart>): void {
    const added = partOrder.find((part) => parts.has(part) && !this.#chosen.has(part));
    const isStillThere = this.#target != null && parts.has(this.#target);
    this.#target = added ?? (isStillThere ? this.#target : nearestPart(this.#target, parts));
    this.#chosen = parts;
    if (isMotionReduced()) {
      this.#settle();
    } else {
      this.#wait();
    }
  }

  stop(): void {
    if (this.#request != null) {
      cancelAnimationFrame(this.#request);
      this.#request = null;
    }
  }

  #advance(elapsed: number): boolean {
    const areTabsMoving = this.#moveTabs(elapsed);
    return this.#moveBook(elapsed) || areTabsMoving;
  }

  #draw(): void {
    const size = canvasSize(this.#canvas);
    const { context } = sizedFrame(this.#canvas, size, this.#scale);
    context.clearRect(0, 0, size.width, size.height);
    const openness = smoothStep(this.#openness);
    const shown = this.#pagesOf(this.#shown);
    const turn = this.#turn;
    const share = smoothStep(turn?.progress ?? 0);
    const stage = { context, pose: steppedBack(poseAt(size, openness, 0), size, share), size };
    const next = turn == null ? shown : this.#pagesOf(turn.part);
    const [early, late] = turn?.isForward === false ? [next, shown] : [shown, next];
    drawBook(stage, { cover: this.#cover.sheet, left: early.left, right: late.right });
    const tabReach = clamp((openness - 0.7) / 0.3);
    drawTabs(
      stage,
      partOrder.map((part) => ({
        color: tabColors[part],
        reach: tabReach * (this.#tabs.get(part) ?? 0),
      })),
    );
    if (turn != null) {
      drawLeaf(stage, {
        back: late.left,
        front: early.right,
        lag: turn.isForward ? 1 : -1,
        turn: turn.isForward ? share : 1 - share,
      });
    }
  }

  #moveBook(elapsed: number): boolean {
    const target = this.#target;
    if (this.#turn != null) {
      this.#moveLeaf(this.#turn, elapsed);
      return true;
    }
    if (target == null) {
      this.#openness = clamp(this.#openness - elapsed / seconds.cover);
      return this.#openness > 0;
    }
    if (this.#openness === 0) {
      this.#shown = target;
    }
    if (this.#openness < 1) {
      this.#openness = clamp(this.#openness + elapsed / seconds.cover);
      return true;
    }
    if (this.#shown === target) {
      return false;
    }
    const isForward = partOrder.indexOf(target) > partOrder.indexOf(this.#shown);
    this.#turn = { isForward, part: target, progress: 0 };
    return true;
  }

  #moveLeaf({ isForward, part, progress }: PageTurn, elapsed: number): void {
    const moved = progress + elapsed / seconds.leaf;
    if (moved < 1) {
      this.#turn = { isForward, part, progress: moved };
    } else {
      this.#shown = part;
      this.#turn = null;
    }
  }

  #moveTabs(elapsed: number): boolean {
    let isMoving = false;
    for (const part of partOrder) {
      const reach = this.#tabs.get(part) ?? 0;
      const goal = this.#tabGoal(part);
      const step = elapsed / seconds.tab;
      const moved = clamp(goal, reach - step, reach + step);
      this.#tabs.set(part, moved);
      isMoving ||= moved !== goal;
    }
    return isMoving;
  }

  #pagesOf(part: BookPart): SamplePages {
    const look = { fontFamily: this.#fontFamily, rootId: this.#rootId, scale: this.#scale };
    const pages = this.#pages.get(part) ?? samplePages(part, look);
    this.#pages.set(part, pages);
    return pages;
  }

  #play(now: number): void {
    const elapsed = Math.min(LONGEST_FRAME, (now - (this.#lastFrame ?? now)) / 1000);
    this.#request = null;
    const isMoving = this.#advance(elapsed);
    this.#lastFrame = isMoving ? now : null;
    this.#draw();
    if (isMoving) {
      this.#wait();
    }
  }

  #settle(): void {
    this.#openness = this.#target == null ? 0 : 1;
    this.#shown = this.#target ?? this.#shown;
    for (const part of partOrder) {
      this.#tabs.set(part, this.#tabGoal(part));
    }
    this.#draw();
  }

  #tabGoal(part: BookPart): number {
    return this.#chosen.has(part) ? mix(0.6, 1, Number(part === this.#target)) : 0;
  }

  #wait(): void {
    this.#request ??= requestAnimationFrame((now) => {
      this.#play(now);
    });
  }
}

function nearestPart(part: BookPart | null, parts: ReadonlySet<BookPart>): BookPart | null {
  const left = partOrder.filter((other) => parts.has(other));
  const place = part == null ? 0 : partOrder.indexOf(part);
  return left.find((other) => partOrder.indexOf(other) > place) ?? left.at(-1) ?? null;
}

function steppedBack(pose: BookPose, { height }: ScreenSize, share: number): BookPose {
  const distance = Math.sin(share * Math.PI);
  const nearness = 1 - distance * 0.16;
  const middle = height / 2;
  const base = middle + (pose.base - middle) * nearness + distance * height * 0.05;
  return { ...pose, base, zoom: pose.zoom * nearness };
}

type PageTurn = { isForward: boolean; part: BookPart; progress: number };

type PreviewLook = { rootId: string; titleLines: ReadonlyArray<string> };
