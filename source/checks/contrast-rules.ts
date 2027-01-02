import { hexadecimalFrom } from '@rafaelss95/toolkit/parsed-number';
import type { SiteFile } from '#source/checks/site-files';

const AMBIENT_LIGHT = 0.05;
const CHANNEL_PATTERN = /.{2}/gu;
const DIGIT_PATTERN = /./gu;
const LEAST_CONTRAST = 4.5;
const MAXIMUM_CHANNEL = 255;
const SHORT_LENGTH = 3;
const STYLE_ENDING = '.css';
const channelWeights = { blue: 0.0722, green: 0.7152, red: 0.2126 };
const gamma = { limit: 0.04045, offset: 0.055, power: 2.4, slope: 12.92 };
const lineColors = ['text-faint', 'warning'] as const;
const surfaces = ['background', 'surface'] as const;
const textColors = ['text', 'text-quiet', 'text-soft', 'warning-text'] as const;

export function contrastProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const styles = files.filter(({ path }) => path.endsWith(STYLE_ENDING));
  const text = styles.map(({ content }) => content).join('\n');
  const weak = textColors.flatMap((color) =>
    surfaces.flatMap((surface) => {
      const values = themeValues(text, color);
      const isWeak = themeValues(text, surface).some(
        (behind, theme) => contrastOf(values[theme] ?? behind, behind) < LEAST_CONTRAST,
      );
      return isWeak && values.length > 0
        ? [`The color ${color} is hard to read on the color ${surface}`]
        : [];
    }),
  );
  const misused = lineColors.flatMap((color) =>
    new RegExp(String.raw`[{;\s]color:\s*var\(--${color}\)`, 'u').test(text)
      ? [`A text takes the color ${color}, which is only for lines and marks`]
      : [],
  );
  return [weak, misused].flat();
}

function contrastOf(text: string, surface: string): number {
  const [light = 0, dark = 0] = [luminanceOf(text), luminanceOf(surface)].toSorted(
    (one, other) => other - one,
  );
  return (light + AMBIENT_LIGHT) / (dark + AMBIENT_LIGHT);
}

function lightOf(channel: string): number {
  const share = hexadecimalFrom(channel) / MAXIMUM_CHANNEL;
  const { limit, offset, power, slope } = gamma;
  return share <= limit ? share / slope : ((share + offset) / (1 + offset)) ** power;
}

function luminanceOf(color: string): number {
  const digits = color.length === SHORT_LENGTH ? color.replaceAll(DIGIT_PATTERN, '$&$&') : color;
  const [red = 0, green = 0, blue = 0] = [...digits.matchAll(CHANNEL_PATTERN)].map(([channel]) =>
    lightOf(channel),
  );
  return red * channelWeights.red + green * channelWeights.green + blue * channelWeights.blue;
}

function themeValues(text: string, name: string): ReadonlyArray<string> {
  const pattern = new RegExp(String.raw`[{;\s]--${name}:\s*#(?<color>[\da-f]+)`, 'giu');
  return [...text.matchAll(pattern)].map(({ groups }) => groups?.color ?? '');
}
