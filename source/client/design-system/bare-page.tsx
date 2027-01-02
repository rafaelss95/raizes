import type { ReactNode } from 'react';

export function BarePage({ text, title }: BarePageProps): ReactNode {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <meta content="noindex, nofollow" name="robots" />
        <meta content="light dark" name="color-scheme" />
        <title>{title}</title>
        <link href="/icons/favicon-32.png" rel="icon" sizes="32x32" type="image/png" />
        <link href="/icons/favicon.svg" rel="icon" type="image/svg+xml" />
        <link href="/icons/apple-touch-icon.png" rel="apple-touch-icon" />
      </head>
      <body>
        <main>
          <h1>{title}</h1>
          <p>{text}</p>
        </main>
      </body>
    </html>
  );
}

type BarePageProps = { text: string; title: string };
