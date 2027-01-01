import type { PathLink } from '#source/client/family/proven-path';
import { isViewer } from '#source/client/app/viewer';
import { ancestorLevels } from '#source/client/family/ancestor-numbers';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { linkDoubt } from '#source/client/family/link-doubt';
import { isWeakLinkBetween, LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { pathLevel, pathStartId } from '#source/client/family/path-level';
import { provenPath } from '#source/client/family/proven-path';
import { byGender, partnerIds } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { rowsHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { moreFoldHtml } from '#source/client/panel/more-fold';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { ownerText, possessiveWords } from '#source/client/texts/documents-texts';
import { ancestorWords } from '#source/client/texts/generation-words';
import { listedText } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

const SHOWN_LINK_COUNT = 2;

export function kinshipLines(id: string): ReadonlyArray<string> {
  const startId = pathStartId();
  const level = id === startId || !isKnownPerson(startId) ? null : pathLevel(id);
  const kinship = kinshipText(startId, id);
  if (kinship == null || level == null) {
    return [];
  }
  const html = `<div>${escapedHtml(kinship)}</div>${otherDegreesHtml(startId, id)}<div class="link-note">${confidenceTexts.levels[level]}</div>${weakLinksHtml(startId, id)}`;
  return [detailLineHtml(confidenceTexts.heading, html)];
}

export function weakLinkListHtml(links: ReadonlyArray<PathLink>): string {
  const rows = links.map((link) => weakLinkHtml(link));
  const hidden = rows.slice(SHOWN_LINK_COUNT);
  return `${rowsHtml(rows.slice(0, SHOWN_LINK_COUNT))}${moreFoldHtml(hidden.length, rowsHtml(hidden))}`;
}

function kinshipText(startId: string, id: string): string | null {
  const kinship = kinshipOf(startId, id);
  const ownerName = isViewer(startId) ? null : firstName(startId);
  return kinshipCopy.isNamed(kinship)
    ? ownerText({ kinship, ownerName, possessive: byGender(id, possessiveWords) })
    : null;
}

function otherDegreesHtml(startId: string, id: string): string {
  const [, ...others] = ancestorLevels(startId, id);
  const words = others.map((level) => kinshipInSentence(byGender(id, ancestorWords(level))));
  return words.length === 0
    ? ''
    : `<div class="link-reason">${escapedHtml(confidenceTexts.otherDegrees(listedText(words), words.length))}</div>`;
}

function pathTo(startId: string, id: string): ReadonlyArray<PathLink> {
  const paths = [id, ...partnerIds(id)].map((other) => provenPath(startId, other));
  return paths.find((path) => path != null) ?? [];
}

function weakLinkHtml({ childId, parentId }: PathLink): string {
  const level = parentageLevel(childId) ?? LinkLevel.PROBABLE;
  const text = confidenceTexts.linkBetween(
    personOf(childId).name,
    byGender(childId, confidenceTexts.childOf),
    personOf(parentId).name,
  );
  const reason = linkDoubt(personOf(childId))?.reason ?? null;
  const words = confidenceTexts.weakLink(confidenceTexts.levels[level], reason);
  return `<button class="chip weak-link" type="button" data-go-to="${childId}"><span>${escapedHtml(text)}</span><small class="weak-link-level">${escapedHtml(words)}</small></button>`;
}

function weakLinksHtml(startId: string, id: string): string {
  const weak = pathTo(startId, id).filter(
    ({ childId, parentId }) =>
      childId !== id && parentageLevel(childId) != null && isWeakLinkBetween(parentId, childId),
  );
  return weak.length === 0
    ? ''
    : `<div class="link-reason">${confidenceTexts.weakWay}</div>${weakLinkListHtml(weak)}`;
}
