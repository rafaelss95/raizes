import { emailNewsTreeText } from '#source/copy';

const MAXIMUM_TITLE_COUNT = 6;

export function titledLines(
  news: ReadonlyArray<TitledNews>,
  countText: CountText = emailNewsTreeText,
): ReadonlyArray<string> {
  const sorted = news.toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
  const titles = [...new Set(sorted.flatMap(({ title }) => title ?? []))].slice(
    0,
    MAXIMUM_TITLE_COUNT,
  );
  const hiddenCount = news.filter(({ title }) => title == null || !titles.includes(title)).length;
  return hiddenCount === 0 ? titles : [...titles, countText(hiddenCount, titles.length)];
}

type CountText = (hiddenCount: number, titleCount: number) => string;

type TitledNews = { createdAt: string; title: string | null };
