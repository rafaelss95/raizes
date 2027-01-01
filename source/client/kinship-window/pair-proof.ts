import type { FamilyDocument } from '#source/client/family/family-types';
import type { PathLink } from '#source/client/family/proven-path';
import type { KinshipPath } from '#source/client/kinship-window/kinship-path';
import { documentLabel } from '#source/client/family/document-label';
import { family, personOf } from '#source/client/family/family-store';
import { isWeakLinkBetween, parentageLevel } from '#source/client/family/link-level';
import { coupleIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { pathLinks } from '#source/client/kinship-window/kinship-path';
import { escapedHtml } from '#source/client/page/dom';
import { rowsHtml } from '#source/client/panel/chips';
import { parentageHtml } from '#source/client/panel/confidence-lines';
import { weakLinkHtml } from '#source/client/panel/kinship-lines';
import { sourceHtml } from '#source/client/panel/source-links';
import { documentCardHtml } from '#source/client/scenes/documents/document-cards';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function pairProofHtml(firstId: string, secondId: string, { points }: KinshipPath): string {
  const steps = points.map(({ step }) => step);
  const links = pathLinks(steps);
  const [onlyLink] = links;
  const sections = [
    links.length === 1 && onlyLink != null ? parentSection(onlyLink) : weakSection(links),
    marriageSection(firstId, secondId),
    documentSection(firstId, secondId),
  ];
  return `<div class="pair-proof" data-part="pair-proof">${sections.join('')}</div>`;
}

function documentSection(firstId: string, secondId: string): string {
  const shared = sharedSources(firstId, secondId);
  const documents = shownDocuments().filter(
    (document) =>
      document.isClue !== true &&
      ([firstId, secondId].every((id) => document.people.includes(id)) ||
        shared.has(documentLabel(document))),
  );
  const pages = (family().sourcePages ?? []).filter(({ text }) => shared.has(text));
  const cards = documents.map((document: FamilyDocument) => documentCardHtml(document));
  const links = pages.map(({ text }) => `<div>${sourceHtml(text)}</div>`);
  const found = [cards, links].flat().join('');
  return sectionHtml(
    kinshipWindowCopy.sharedDocuments,
    found.length === 0 ? `<p>${kinshipWindowCopy.withoutDocument}</p>` : found,
  );
}

function marriageSection(firstId: string, secondId: string): string {
  const told = coupleIds(firstId).includes(secondId) ? toldMarriageOf(firstId, secondId) : null;
  return told == null ? '' : sectionHtml(panelCopy.marriage, `<p>${escapedHtml(told.text)}</p>`);
}

function parentSection({ childId }: PathLink): string {
  const level = parentageLevel(childId);
  return level == null
    ? ''
    : sectionHtml(confidenceTexts.heading, `<div>${parentageHtml(personOf(childId), level)}</div>`);
}

function sectionHtml(title: string, html: string): string {
  return `<section class="pair-proof-section"><h3 class="pair-proof-title">${title}</h3>${html}</section>`;
}

function sharedSources(firstId: string, secondId: string): ReadonlySet<string> {
  const { sources = [] } = personOf(firstId);
  const { sources: others = [] } = personOf(secondId);
  return new Set(sources.filter((source) => others.includes(source)));
}

function weakSection(links: ReadonlyArray<PathLink>): string {
  const weak = links.filter(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
  return weak.length === 0
    ? ''
    : sectionHtml(
        kinshipWindowCopy.dashedLine,
        `<p>${kinshipWindowCopy.weakCount(weak.length, links.length)}</p>${rowsHtml(weak.map((link) => weakLinkHtml(link)))}`,
      );
}
