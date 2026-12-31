import { expect, test } from 'vitest';
import {
  ancestorCountText,
  descendantCountText,
  enteredGenerationText,
  Greeting,
  greetingText,
} from '#source/client/texts/opening-texts';

test.each([
  [{ count: 1, isWomenOnly: false, isYou: false, level: 1 }, 'o pai'],
  [{ count: 1, isWomenOnly: true, isYou: true, level: 1 }, 'sua mãe'],
  [{ count: 2, isWomenOnly: false, isYou: true, level: 1 }, 'seus pais'],
  [{ count: 1, isWomenOnly: true, isYou: false, level: 2 }, 'incluindo a avó'],
  [{ count: 4, isWomenOnly: false, isYou: false, level: 3 }, 'incluindo os 4 bisavós'],
  [{ count: 3, isWomenOnly: false, isYou: true, level: 6 }, 'incluindo seus 3 pentavós'],
  [{ count: 1, isWomenOnly: true, isYou: true, level: 7 }, 'incluindo sua hexavó'],
  [{ count: 2, isWomenOnly: false, isYou: true, level: 8 }, 'incluindo seus 2 heptavós'],
  [{ count: 3, isWomenOnly: false, isYou: true, level: 11 }, 'incluindo seus 3 decavós'],
  [{ count: 1, isWomenOnly: true, isYou: true, level: 12 }, 'incluindo sua undecavó (11ª)'],
  [{ count: 3, isWomenOnly: false, isYou: true, level: 13 }, 'incluindo seus 3 duodecavós (12ºs)'],
])('names the generation %o', (generation, text) => {
  expect(enteredGenerationText(generation)).toBe(text);
});

test('counts the family', () => {
  const couple = { count: 2 };
  expect(ancestorCountText(1, 'Ana')).toBe('pessoa veio antes de Ana');
  expect(ancestorCountText(couple.count, 'Ana')).toBe('pessoas vieram antes de Ana');
  expect(descendantCountText(1)).toBe('e 1 já veio depois');
  expect(greetingText('Ana', Greeting.BIRTHDAY)).toBe('Feliz aniversário, Ana');
});
