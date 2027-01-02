import { renderToStaticMarkup } from 'react-dom/server';
import { BarePage } from '#source/client/design-system/bare-page';
import { copy } from '#source/copy';

export function placeholderPageHtml(): string {
  const page = <BarePage text={copy.text.pageInPreparation} title={copy.text.siteName} />;
  return `<!doctype html>${renderToStaticMarkup(page)}`;
}
