import { isBirthdayToday } from '#source/client/family/birthday-today';
import { familySideColor } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { flowerHtml } from '#source/client/tree/flower';

const FLOWER_PIXELS = 17;
const LARGE_CLASS = 'larger';
const LARGE_FLOWER_PIXELS = 30;

export function monogramHtml(
  id: string,
  className = '',
  letters = initials(personOf(id).name),
): string {
  const size = className.includes(LARGE_CLASS) ? LARGE_FLOWER_PIXELS : FLOWER_PIXELS;
  const flower = isBirthdayToday(id) ? flowerHtml({ moment: 300, size, x: '88%', y: '14%' }) : '';
  return `<span class="monogram ${className}" data-monogram="${id}" style="--color:${familySideColor(id)}" aria-hidden="true">${escapedHtml(letters)}${flower}</span>`;
}
