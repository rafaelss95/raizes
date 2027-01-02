import { sessionEndedText } from '#source/client/texts/session-texts';
import { copy } from '#source/copy';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';

const SIGN_OUT_PATH = '/cdn-cgi/access/logout';
const PAGE_STYLE = [
  'body{display:grid;font:1.0625rem/1.5 system-ui,sans-serif;margin:0;min-height:100dvh;place-items:center}',
  'main{max-width:26rem;padding:1.5rem;text-align:center}',
  'h1{font-size:1.5rem;line-height:1.25}',
  'a{background:hsl(141 33% 26%);border-radius:.5rem;color:white;display:block;padding:.75rem 1rem;text-decoration:none}',
].join('');
const TRY_AGAIN_LINK = `<a href="/">${copy.access.tryAgain}</a>`;
const SIGN_OUT_LINK = `<a href="${SIGN_OUT_PATH}">${copy.access.changeAccount}</a>`;
const OUT_OF_SERVICE: number = HttpStatus.OUT_OF_SERVICE;
const refusals = new Map<number, RefusalTexts>([
  [
    HttpStatus.FORBIDDEN,
    { link: SIGN_OUT_LINK, text: copy.access.refused, title: copy.access.refusedTitle },
  ],
  [
    HttpStatus.UNAUTHORIZED,
    { link: TRY_AGAIN_LINK, text: copy.access.signIn, title: copy.access.signInTitle },
  ],
]);
const failure: RefusalTexts = {
  link: TRY_AGAIN_LINK,
  text: copy.access.failure,
  title: copy.access.failureTitle,
};
const preparation: RefusalTexts = {
  link: TRY_AGAIN_LINK,
  text: copy.access.preparation,
  title: copy.access.preparationTitle,
};

export function failurePage(): Response {
  return closedPage(failure, OUT_OF_SERVICE);
}

export function refusalPage(status: number): Response {
  return closedPage(refusals.get(status) ?? preparation, status);
}

export function sessionEndedPage({ href }: URL): Response {
  const address = `${SIGN_OUT_PATH}?returnTo=${encodeURIComponent(href)}`;
  const link = `<a href="${address}">${copy.access.signInAgain}</a>`;
  const text = sessionEndedText(GUEST_SESSION_IN_HOURS);
  return closedPage({ link, text, title: copy.access.sessionEndedTitle }, HttpStatus.UNAUTHORIZED);
}

function closedPage({ link, text, title }: RefusalTexts, status: number): Response {
  const page = [
    '<!doctype html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex, nofollow">',
    '<meta name="color-scheme" content="light dark">',
    textElement('title', copy.text.siteName),
    textElement('style', PAGE_STYLE),
    '</head>',
    '<body>',
    '<main>',
    textElement('h1', title),
    textElement('p', text),
    link,
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
  return new Response(page, {
    headers: {
      'cache-control': 'no-store',
      ...(status !== OUT_OF_SERVICE && { 'clear-site-data': '"cache"' }),
      'content-type': 'text/html; charset=utf-8',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex, nofollow',
    },
    status,
  });
}

function textElement(tag: string, text: string): string {
  return `<${tag}>${text}</${tag}>`;
}

type RefusalTexts = { link: string; text: string; title: string };
