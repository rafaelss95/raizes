import type { Person } from '#source/client/family/family-types';
import { documentLabel } from '#source/client/family/document-label';
import { escapedHtml } from '#source/client/page/dom';
import { addressesInSources, sourceHtml } from '#source/client/panel/source-links';
import {
  documentsOf,
  linksWithoutDocument,
  personDocumentHtml,
} from '#source/client/scenes/documents/document-cards';
import { sourceLinkText } from '#source/client/texts/documents-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function paperGroupHtml(person: Person): string {
  const papers = [
    documentsOf(person.id).map((document) => personDocumentHtml(document)),
    linkHtmls(person),
    sourceHtmls(person),
  ].flat();
  return papers.length === 0
    ? ''
    : `<details class="paper-group"><summary class="paper-group-toggle"><span>${panelCopy.papers}</span><span class="paper-count">${String(papers.length)}</span></summary><div class="paper-list">${papers.join('')}</div></details>`;
}

function linkHtmls(person: Person): ReadonlyArray<string> {
  const shown = addressesInSources(person.sources ?? []);
  return linksWithoutDocument(person).flatMap(({ address, title }) =>
    shown.has(address)
      ? []
      : `<a class="paper-link" href="${escapedHtml(address)}" target="_blank" rel="noopener">${escapedHtml(title)}<span class="paper-site">${sourceLinkText(address)}</span></a>`,
  );
}

function sourceHtmls({ id, sources = [] }: Person): ReadonlyArray<string> {
  const shown = new Set(
    documentsOf(id).flatMap((document) => [documentLabel(document), document.title]),
  );
  return sources.flatMap((source) =>
    shown.has(source) ? [] : `<div class="paper-source">${sourceHtml(source)}</div>`,
  );
}
