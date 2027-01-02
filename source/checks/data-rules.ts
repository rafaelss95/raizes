import type { SiteFile } from '#source/checks/site-files';

const CURLY_QUOTE_PATTERN = /[\u2018-\u201E]/u;

export function curlyQuoteProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  return files.flatMap(({ content, path }) =>
    content
      .toString('utf8')
      .split('\n')
      .flatMap((line, index) =>
        CURLY_QUOTE_PATTERN.test(line)
          ? [`${path}:${String(index + 1)} uses a curly quote, write a straight one`]
          : [],
      ),
  );
}
