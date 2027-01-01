import { escapedHtml } from '#source/client/page/dom';
import { cardCopy } from '#source/client/texts/card-texts';

const CROSS_ICON =
  '<svg aria-hidden="true" class="cross-icon" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.3" viewBox="0 0 8 12"><path d="M4 .7v10.6M1 4h6"/></svg>';
const SERIF_CROSS = `<tspan font-family="Georgia, serif">${cardCopy.cross}</tspan>`;

export function crossIconsIn(html: string): string {
  return html.replaceAll(cardCopy.cross, CROSS_ICON);
}

export function withCrossIcon(text: string): string {
  return crossIconsIn(escapedHtml(text));
}

export function withSerifCross(text: string): string {
  return escapedHtml(text).replaceAll(cardCopy.cross, SERIF_CROSS);
}
