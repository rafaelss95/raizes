import type { FamilyDocument } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import type { PathLink } from '#source/client/family/proven-path';
import type { KinshipPath } from '#source/client/kinship-window/kinship-path';
import { documentLabel } from '#source/client/family/document-label';
import { family, personOf } from '#source/client/family/family-store';
import { isWeakLinkBetween, parentageLevel } from '#source/client/family/link-level';
import { coupleIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { pathLinks } from '#source/client/kinship-window/kinship-path';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';

export function pairProof(firstId: string, secondId: string, { points }: KinshipPath): PairProof {
  const links = pathLinks(points.map(({ step }) => step));
  const [onlyLink] = links;
  const parentage = links.length === 1 && onlyLink != null ? parentageOf(onlyLink) : null;
  const weakLinks =
    links.length === 1
      ? []
      : links.filter(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
  const isCouple = coupleIds(firstId).includes(secondId);
  return {
    linkCount: links.length,
    marriage: isCouple ? (toldMarriageOf(firstId, secondId)?.text ?? null) : null,
    parentage,
    weakLinks,
    ...sharedPapers(firstId, secondId),
  };
}

function parentageOf({ childId }: PathLink): ProvenParentage | null {
  const level = parentageLevel(childId);
  return level == null ? null : { childId, level };
}

function sharedPapers(firstId: string, secondId: string): SharedPapers {
  const { sources = [] } = personOf(firstId);
  const own = new Set(sources);
  const shared = new Set(personOf(secondId).sources?.filter((source) => own.has(source)));
  const documents = shownDocuments().filter(
    (document) =>
      document.isClue !== true &&
      ([firstId, secondId].every((id) => document.people.includes(id)) ||
        shared.has(documentLabel(document))),
  );
  const pages = (family().sourcePages ?? []).flatMap(({ text }) => (shared.has(text) ? text : []));
  return { documents, pages };
}

export type PairProof = ProvenLinks & SharedPapers;

type ProvenLinks = {
  linkCount: number;
  marriage: string | null;
  parentage: ProvenParentage | null;
  weakLinks: ReadonlyArray<PathLink>;
};

type ProvenParentage = { childId: string; level: LinkLevel };

type SharedPapers = { documents: ReadonlyArray<FamilyDocument>; pages: ReadonlyArray<string> };
