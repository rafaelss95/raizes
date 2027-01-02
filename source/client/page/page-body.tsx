import { renderToStaticMarkup } from 'react-dom/server';
import { PageBody } from '#source/client/features/page-shell/page-body';

export function pageBodyHtml({ brandLabel, updateText }: PageTexts): string {
  return renderToStaticMarkup(<PageBody brandLabel={brandLabel} updateText={updateText} />);
}

type PageTexts = { brandLabel: string; updateText: string };
