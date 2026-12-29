const FONT =
  '600 100px "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif", Georgia, serif';
const FONT_PIXELS = 100;
const widths = new Map<string, number>();
let ruler: CanvasRenderingContext2D | null = null;

export function widthInLetters(word: string): number {
  const known = widths.get(word) ?? measuredWidth(word);
  widths.set(word, known);
  return known;
}

function measuredWidth(word: string): number {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (ruler == null) {
    return word.length;
  }
  ruler.font = FONT;
  return ruler.measureText(word).width / FONT_PIXELS;
}
