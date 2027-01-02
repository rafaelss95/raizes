import type { Point } from '#source/client/motion/curves';
import type { BookFont, PageSize } from '#source/client/scenes/book/book-types';

type BookMetrics = {
  printable: (text: string, font: BookFont) => string;
  widthOf: (text: string, size: WrittenSize) => number;
};

export type BookPress = {
  addPage: (background: string) => BookSurface;
  finish: (title: string, origins: ReadonlyArray<string>) => Promise<Uint8Array>;
  metrics: BookMetrics;
  paper: PageSize;
};

export type BookSurface = {
  ellipse: (center: Point, radius: number, look: ShapeLook) => void;
  line: (start: Point, end: Point, color: string) => void;
  path: (data: string, look: ShapeLook) => void;
  photo: (file: string, area: ImageArea, writeMissing: () => void) => Promise<boolean>;
  picture: (drawing: Drawing, area: ImageArea) => Promise<void>;
  rectangle: (area: ImageArea, look: ShapeLook) => void;
  text: (text: string, place: PressedText) => void;
};

export type Drawing = {
  draw: (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void;
  scale: number;
};

export type ImageArea = { height: number; width: number; x: number; y: number };

export type PressedText = {
  angle?: number;
  color: string;
  font: BookFont;
  size: number;
  width: number;
  x: number;
  y: number;
};

export type ShapeLook = { border?: string; borderWidth?: number; fill?: string; opacity?: number };

export type WrittenSize = { font: BookFont; size: number };
