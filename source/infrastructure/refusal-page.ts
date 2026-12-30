import { textElement } from '#source/client/placeholder-page';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';

const SIGN_OUT_PATH = '/cdn-cgi/access/logout';
const TRY_AGAIN_LINK = `<a href="/">${copy.access.tryAgain}</a>`;
const SIGN_OUT_LINK = `<a href="${SIGN_OUT_PATH}">${copy.access.changeAccount}</a>`;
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
const preparation: RefusalTexts = {
  link: TRY_AGAIN_LINK,
  text: copy.access.preparation,
  title: copy.access.preparationTitle,
};

export function refusalPage(status: number): Response {
  const { link, text, title } = refusals.get(status) ?? preparation;
  const page = [
    '<!doctype html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex, nofollow">',
    '<meta name="color-scheme" content="light dark">',
    textElement('title', copy.text.siteName),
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
      'content-type': 'text/html; charset=utf-8',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex, nofollow',
    },
    status,
  });
}

type RefusalTexts = { link: string; text: string; title: string };
