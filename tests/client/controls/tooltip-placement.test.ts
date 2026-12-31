import { expect, test } from 'vitest';
import {
  besideTooltipPlacement,
  helpTooltipPlacement,
  iconTooltipPlacement,
} from '#source/client/controls/tooltip-placement';

const screen = { height: 800, width: 400 };
const tooltip = { height: 100, width: 200 };

test('puts a help tooltip below its button and inside the screen', () => {
  const button = { bottom: 120, left: 300, top: 100, width: 20 };
  expect(helpTooltipPlacement({ button, screen, tooltip })).toStrictEqual({
    left: 188,
    maximumHeight: null,
    top: 126,
  });
});

test('puts a help tooltip above a button at the foot of the screen', () => {
  const button = { bottom: 780, left: 0, top: 760, width: 20 };
  expect(helpTooltipPlacement({ button, screen, tooltip })).toStrictEqual({
    left: 12,
    maximumHeight: null,
    top: 654,
  });
});

test('makes a help tooltip scroll when it fits on neither side', () => {
  const button = { bottom: 420, left: 50, top: 400, width: 20 };
  const tallTooltip = { height: 700, width: 200 };
  expect(helpTooltipPlacement({ button, screen, tooltip: tallTooltip })).toStrictEqual({
    left: 50,
    maximumHeight: 382,
    top: 12,
  });
});

test('centers an icon tooltip and moves it above at the foot of the screen', () => {
  const button = { bottom: 60, left: 190, top: 40, width: 20 };
  expect(iconTooltipPlacement({ button, screen, tooltip })).toStrictEqual({ left: 100, top: 66 });
  const lowButton = { bottom: 790, left: 390, top: 770, width: 10 };
  expect(iconTooltipPlacement({ button: lowButton, screen, tooltip })).toStrictEqual({
    left: 188,
    top: 664,
  });
});

test('puts a tooltip beside its link, or below it without room', () => {
  const button = { bottom: 220, left: 50, top: 200, width: 100 };
  expect(besideTooltipPlacement({ button, screen, tooltip })).toStrictEqual({
    left: 156,
    top: 160,
  });
  const low = { ...button, bottom: 795, top: 775 };
  expect(besideTooltipPlacement({ button: low, screen, tooltip })).toStrictEqual({
    left: 156,
    top: 688,
  });
  const wide = { ...button, width: 200 };
  expect(besideTooltipPlacement({ button: wide, screen, tooltip })).toStrictEqual({
    left: 50,
    top: 226,
  });
});
