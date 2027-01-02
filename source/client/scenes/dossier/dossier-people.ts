import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { PathLink } from '#source/client/family/proven-path';
import { isViewer } from '#source/client/app/viewer';
import { isLockedDocument } from '#source/client/family/document-access';
import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { pathStartId } from '#source/client/family/path-level';
import { provenPath } from '#source/client/family/proven-path';
import { ancestorDepths } from '#source/client/family/relatives';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { ancestorsText, onlyText, pathText } from '#source/client/texts/dossier-texts';

export enum DossierReach {
  ANCESTORS = 'ancestors',
  PATH = 'path',
  PERSON = 'person',
}

export function dossierChoices(personId: string): ReadonlyArray<DossierChoice> {
  const links = pathLinks(personId);
  const ancestors = ancestorIds(personId);
  const name = firstName(personId);
  const startId = pathStartId();
  const viewerName = isViewer(startId) ? null : firstName(startId);
  return [
    choiceOf(DossierReach.PERSON, onlyText(name), { ids: [personId], links: [] }),
    links.length === 0
      ? []
      : choiceOf(DossierReach.PATH, pathText(name, viewerName), {
          ids: pathIds(personId, links),
          links,
        }),
    ancestors.length <= 1
      ? []
      : choiceOf(DossierReach.ANCESTORS, ancestorsText(name), { ids: ancestors, links: [] }),
  ].flat();
}

function ancestorIds(personId: string): ReadonlyArray<string> {
  const depths = ancestorDepths(personId);
  const depthOf = (id: string): number => depths.get(id) ?? 0;
  return [...depths.keys()].toSorted((one, other) => depthOf(one) - depthOf(other));
}

function choiceOf(reach: DossierReach, title: string, { ids, links }: Lineage): DossierChoice {
  const people = ids.flatMap((id) => {
    const person = personOf(id);
    return person.isPlaceholder === true ? [] : [person];
  });
  const included = new Set(people.map(({ id }) => id));
  const documents = shownDocuments().filter(
    (document) =>
      !isLockedDocument(document) &&
      [document.ownerIds, document.people].flat().some((id) => included.has(id)),
  );
  return { documents, links, people, reach, title };
}

function pathIds(personId: string, links: ReadonlyArray<PathLink>): ReadonlyArray<string> {
  const ids = [personId];
  for (const { childId, parentId } of links) {
    ids.push(ids.at(-1) === childId ? parentId : childId);
  }
  return ids;
}

function pathLinks(personId: string): ReadonlyArray<PathLink> {
  return provenPath(personId, pathStartId()) ?? [];
}

export type DossierChoice = {
  documents: ReadonlyArray<FamilyDocument>;
  links: ReadonlyArray<PathLink>;
  people: ReadonlyArray<Person>;
  reach: DossierReach;
  title: string;
};

type Lineage = { ids: ReadonlyArray<string>; links: ReadonlyArray<PathLink> };
