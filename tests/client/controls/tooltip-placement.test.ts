import { expect, test } from 'vitest';
import { helpNotePlacement } from '#source/client/controls/tooltip-placement';

const screen = { height: 800, width: 400 };
const tooltip = { height: 100, width: 200 };

test('puts a help tooltip below its button and inside the screen', () => {
  const button = { bottom: 120, left: 300, top: 100, width: 20 };
  expect(helpNotePlacement({ button, screen, tooltip })).toStrictEqual({
    left: 188,
    maximumHeight: null,
    top: 126,
  });
});

test('puts a help tooltip above a button at the foot of the screen', () => {
  const button = { bottom: 780, left: 0, top: 760, width: 20 };
  expect(helpNotePlacement({ button, screen, tooltip })).toStrictEqual({
    left: 12,
    maximumHeight: null,
    top: 654,
  });
});

test('makes a help tooltip scroll when it fits on neither side', () => {
  const button = { bottom: 420, left: 50, top: 400, width: 20 };
  const tallTooltip = { height: 700, width: 200 };
  expect(helpNotePlacement({ button, screen, tooltip: tallTooltip })).toStrictEqual({
    left: 50,
    maximumHeight: 382,
    top: 12,
  });
});
