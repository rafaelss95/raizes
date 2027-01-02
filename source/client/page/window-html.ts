const CLOSE_BUTTON_HTML =
  '<button class="button button-icon window-close" data-dismiss data-label="{page.close}" data-page-aria-label="{page.close}" data-part="close" type="button">{icon.close}</button>';
const CLOSE_BUTTON_MARK = '{window.close}';
const HEAD_PATTERN = /<header data-window-head>(?<head>[\s\S]*?)<\/header>/u;
const TITLE_MARK = 'data-window-name';
const WINDOW_PATTERN =
  /<template\s+class="(?<classes>[^"]*)"(?<attributes>[^>]*?)\s+data-window="(?<name>[\w-]+)"(?:\s+data-window-title="(?<title>[^"]*)")?\s*>(?<content>[\s\S]*?)<\/template>/u;
const WINDOWS_PATTERN = new RegExp(WINDOW_PATTERN.source, 'gu');

export function withWindows(html: string): string {
  return html
    .replaceAll(WINDOWS_PATTERN, (written) => windowHtml(writtenWindow(written)))
    .replaceAll(CLOSE_BUTTON_MARK, CLOSE_BUTTON_HTML);
}

function windowHtml({ attributes, classes, content, name, title }: WrittenWindow): string {
  const titleId = `${name}-title`;
  const written =
    HEAD_PATTERN.exec(content)?.groups?.head ??
    `<h2 class="window-title" ${TITLE_MARK}>${title}</h2>`;
  const head = written.replace(TITLE_MARK, `id="${titleId}"`);
  const label = written.includes(TITLE_MARK)
    ? `aria-labelledby="${titleId}"`
    : `data-page-aria-label="${title}"`;
  return `<div aria-modal="true" class="list-window suggestion-modal ${classes}" data-element="${name}-modal" ${label}${attributes} hidden role="dialog" tabindex="-1"><div class="list-box suggestion-box"><div class="window-head">${head}${CLOSE_BUTTON_MARK}</div>${content.replace(HEAD_PATTERN, '')}</div></div>`;
}

function writtenWindow(html: string): WrittenWindow {
  const {
    attributes = '',
    classes = '',
    content = '',
    name = '',
    title = '',
  } = WINDOW_PATTERN.exec(html)?.groups ?? {};
  return { attributes, classes, content, name, title };
}

type WrittenWindow = {
  attributes: string;
  classes: string;
  content: string;
  name: string;
  title: string;
};
