const MARKUP_PATTERN = /<[^>]*>|&\w+;/gu;

export function plainText(html: string): PlainText {
  const places: MarkupPlace[] = [];
  let text = '';
  let place = 0;
  const addText = (end: number): void => {
    places.push({ inMarkup: place, inText: text.length, length: end - place });
    text += html.slice(place, end);
  };
  for (const { 0: markup, index } of html.matchAll(MARKUP_PATTERN)) {
    addText(index);
    text += markup.startsWith('&') ? ' ' : '';
    place = index + markup.length;
  }
  addText(html.length);
  return { places, text };
}

export function spansInMarkup(
  places: ReadonlyArray<MarkupPlace>,
  { end, start }: TextSpan,
): ReadonlyArray<MarkupSpan> {
  return places.flatMap(({ inMarkup, inText, length }) => {
    const first = Math.max(start, inText);
    const last = Math.min(end, inText + length);
    return first < last
      ? [{ end: inMarkup + last - inText, start: inMarkup + first - inText }]
      : [];
  });
}

export type MarkupPlace = { inMarkup: number; inText: number; length: number };

export type MarkupSpan = { end: number; start: number };

export type PlainText = { places: ReadonlyArray<MarkupPlace>; text: string };

type TextSpan = { end: number; start: number };
