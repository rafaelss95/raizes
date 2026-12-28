import { copy } from '#source/copy';

export function placeholderPage(): string {
  return [
    '<!doctype html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex, nofollow">',
    '<meta name="color-scheme" content="light dark">',
    textElement('title', copy.text.siteName),
    '<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">',
    '<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">',
    '</head>',
    '<body>',
    '<main>',
    textElement('h1', copy.text.siteName),
    textElement('p', copy.text.pageInPreparation),
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

export function textElement(tag: string, text: string): string {
  return `<${tag}>${text}</${tag}>`;
}
