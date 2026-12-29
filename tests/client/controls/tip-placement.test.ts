import { expect, test } from 'vitest';
import { helpTipPlacement, iconTipPlacement } from '#source/client/controls/tip-placement';

const screen = { height: 800, width: 400 };
const tip = { height: 100, width: 200 };

test('puts a help tip below its button and inside the screen', () => {
  const button = { bottom: 120, left: 300, top: 100, width: 20 };
  expect(helpTipPlacement({ button, screen, tip })).toStrictEqual({
    left: 188,
    maximumHeight: null,
    top: 126,
  });
});

test('puts a help tip above a button at the foot of the screen', () => {
  const button = { bottom: 780, left: 0, top: 760, width: 20 };
  expect(helpTipPlacement({ button, screen, tip })).toStrictEqual({
    left: 12,
    maximumHeight: null,
    top: 654,
  });
});

test('makes a help tip scroll when it fits on neither side', () => {
  const button = { bottom: 420, left: 50, top: 400, width: 20 };
  const tallTip = { height: 700, width: 200 };
  expect(helpTipPlacement({ button, screen, tip: tallTip })).toStrictEqual({
    left: 50,
    maximumHeight: 382,
    top: 12,
  });
});

test('centers an icon tip and moves it above at the foot of the screen', () => {
  const button = { bottom: 60, left: 190, top: 40, width: 20 };
  expect(iconTipPlacement({ button, screen, tip })).toStrictEqual({ left: 100, top: 66 });
  const lowButton = { bottom: 790, left: 390, top: 770, width: 10 };
  expect(iconTipPlacement({ button: lowButton, screen, tip })).toStrictEqual({
    left: 188,
    top: 664,
  });
});
