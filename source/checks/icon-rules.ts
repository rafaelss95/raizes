import type { SiteFile } from '#source/checks/site-files';

const CLASS_NAME_PATTERN = /\.(?<name>[\w-]+)/gu;
const CLASS_PATTERN = /\bclass="(?<names>[\w -]+)/u;
const COMBINATOR_PATTERN = /[\s>+~]+/u;
const COMMENT_PATTERN = /\/\*.*?\*\//gsu;
const HOST_PATTERN =
  /<(?<tag>a|button|label|summary)\b(?<attributes>[^>]*)>(?<inside>.*?)<\/\k<tag>>/gsu;
const ICON_PATTERN = /<svg|_ICON\}|LockHtml\(\)|data-admin-mark/u;
const NUDGE_PATTERN =
  /^\s*(?:vertical-align:|(?:margin-block|margin-bottom|margin-top|top|transform|translate):[^;]*[1-9])/mu;
const OFF_CENTER_PATTERN =
  /^\s*(?:align-items: (?!center)|display: (?:block|inline|inline-block);)/mu;
const PLACED_PATTERN = /^\s*position: absolute;/mu;
const RULE_PATTERN = /(?<selectors>[^{};]+)\{(?<body>[^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/gu;
const ICON_TARGET_PATTERN = /(?:svg|\.admin-lock)$/u;

export function iconProblems(
  markupFiles: ReadonlyArray<SiteFile>,
  styles: ReadonlyArray<SiteFile>,
): ReadonlyArray<string> {
  const names = new Set(markupFiles.flatMap(({ content }) => hostNames(content.toString('utf8'))));
  return styles.flatMap(({ content, path }) =>
    rulesOf(content.toString('utf8')).flatMap(({ body, target }) => {
      if (ICON_TARGET_PATTERN.test(target)) {
        return NUDGE_PATTERN.test(body) && !PLACED_PATTERN.test(body)
          ? [`${path} moves the icon of ${target}`]
          : [];
      }
      const isHost = [...target.matchAll(CLASS_NAME_PATTERN)].some(({ groups }) =>
        names.has(groups?.name ?? ''),
      );
      return isHost && OFF_CENTER_PATTERN.test(body)
        ? [`${path} takes the icon of ${target} off the center`]
        : [];
    }),
  );
}

function hostNames(text: string): ReadonlyArray<string> {
  return [...text.matchAll(HOST_PATTERN)].flatMap(({ groups }) => {
    const names = CLASS_PATTERN.exec(groups?.attributes ?? '')?.groups?.names ?? '';
    return ICON_PATTERN.test(groups?.inside ?? '') ? names.split(' ').filter(Boolean) : [];
  });
}

function rulesOf(text: string): ReadonlyArray<StyleRule> {
  return [...text.replaceAll(COMMENT_PATTERN, '').matchAll(RULE_PATTERN)].flatMap(({ groups }) =>
    (groups?.selectors ?? '')
      .split(',')
      .map((selector) => ({
        body: groups?.body ?? '',
        target: selector.trim().split(COMBINATOR_PATTERN).at(-1) ?? '',
      })),
  );
}

type StyleRule = { body: string; target: string };
