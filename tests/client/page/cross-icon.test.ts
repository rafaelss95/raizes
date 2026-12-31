import { expect, test } from 'vitest';
import { withCrossIcon, withSerifCross } from '#source/client/page/cross-icon';
import { cardCopy } from '#source/client/texts/card-texts';

test('draws the cross and keeps the text safe', () => {
  const html = withCrossIcon(`${cardCopy.full.deceasedWithoutDate} <b>`);
  expect(html).toContain('<svg aria-hidden="true"');
  expect(html).not.toContain(cardCopy.cross);
  expect(html).toContain('Sem data &lt;b&gt;');
});

test('leaves other texts as they are', () => {
  expect(withCrossIcon(cardCopy.full.withoutDate)).toBe(cardCopy.full.withoutDate);
});

test('keeps the cross in the drawn text of the fan, with a font that aligns it', () => {
  expect(withSerifCross(cardCopy.cross)).toContain(`serif">${cardCopy.cross}</tspan>`);
});
