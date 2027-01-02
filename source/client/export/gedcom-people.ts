import type { Couple } from '#source/client/export/gedcom-couples';
import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { SourceList } from '#source/client/export/gedcom-sources';
import type {
  Godparent,
  Person,
  PersonDetail,
  PersonPlace,
} from '#source/client/family/family-types';
import { marriageOf } from '#source/client/export/gedcom-couples';
import { gedcomDate } from '#source/client/export/gedcom-dates';
import { detailText, eventNodes } from '#source/client/export/gedcom-facts';
import {
  gedcomNode,
  gedcomPointer,
  gedcomRecord,
  gedcomText,
} from '#source/client/export/gedcom-lines';
import { isProfile } from '#source/client/export/gedcom-sources';
import { personOf } from '#source/client/family/family-store';
import { LifeFact, Sex } from '#source/client/family/family-types';
import { godparentWithSpouse } from '#source/client/family/godparent-groups';
import { LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { splitName } from '#source/client/family/names';
import { siblingsWithoutParents } from '#source/client/family/relatives';
import { toldMarriages } from '#source/client/family/told-marriages';
import { factSource } from '#source/client/panel/facts';
import { cardCopy } from '#source/client/texts/card-texts';
import { exportTexts, parentageText } from '#source/client/texts/export-texts';
import {
  godparentRemark,
  godparentTexts,
  godparentWithRemark,
} from '#source/client/texts/godparent-texts';
import { labeledText } from '#source/client/texts/labeled-text';
import { panelCopy } from '#source/client/texts/panel-texts';

const ASIDE_PATTERN = /\s*\(.*$/u;
const LONGEST_OCCUPATION_LENGTH = 90;
const LONGEST_REFERENCE_LENGTH = 20;
const UNKNOWN_SEX_TAG = 'U';
const YEAR_PATTERN = /\b\d{4}\b/u;
const factsInRecord = new Set<LifeFact | undefined>([
  LifeFact.BAPTISM,
  LifeFact.BIRTH,
  LifeFact.BURIAL,
  LifeFact.DEATH,
]);
const sexTags: Readonly<Record<Sex, string>> = { [Sex.FEMALE]: 'F', [Sex.MALE]: 'M' };

export function personRecord(person: Person, links: RecordLinks, sources: SourceList): GedcomNode {
  const { id, isDeceased } = person;
  const { couples, hypothesisIds, personIds, recordId } = links;
  const own = couples.filter(({ partnerIds }) => partnerIds.includes(id));
  const parents = couples.filter(({ childIds }) => childIds.includes(id));
  return gedcomRecord(
    'INDI',
    recordId,
    [
      isDeceased === true ? [] : [gedcomNode('RESN', 'confidential')],
      nameNode(person),
      gedcomNode('SEX', sexTag(person)),
      lifeNodes(person, sources),
      (person.details ?? []).flatMap((detail) => occupationNodes(detail)),
      (person.places ?? []).flatMap((place) => homeNodes(place)),
      parents.map((couple) => parentsNode(id, couple)),
      own.map((couple) => gedcomPointer('FAMS', couple.id)),
      godparentNodes(person, personIds),
      id.length > LONGEST_REFERENCE_LENGTH ? [] : [gedcomNode('REFN', id)],
      notesOf(person, own).map((note) => gedcomText('NOTE', note)),
      hypothesisIds.map((hypothesisId) => gedcomPointer('NOTE', hypothesisId)),
      sources.personCitations(person),
    ].flat(),
  );
}

function godparentNodes(
  { godparents = [] }: Person,
  personIds: ReadonlyMap<string, string>,
): ReadonlyArray<GedcomNode> {
  return godparents.flatMap((godparent) => {
    const recordId = personIds.get(godparent.personId ?? '');
    if (recordId == null) {
      return [];
    }
    const remark = godparentRemark(godparentWithSpouse(godparent, godparents));
    const children = [
      gedcomNode('RELA', 'Godparent'),
      remark.length === 0 ? [] : gedcomText('NOTE', remark),
    ].flat();
    return [{ ...gedcomPointer('ASSO', recordId), children }];
  });
}

function outsiderTexts({ godchildren = [], godparents = [] }: Person): ReadonlyArray<string> {
  return [
    outsiderText(
      godparentTexts.godparents,
      godparents.map((godparent) => godparentWithSpouse(godparent, godparents)),
    ),
    outsiderText(godparentTexts.godchildren, godchildren),
  ].flat();
}

function outsiderText(label: string, godparents: ReadonlyArray<Godparent>): ReadonlyArray<string> {
  const names = godparents.flatMap((godparent) =>
    godparent.name == null ? [] : [godparentWithRemark(godparent.name, godparent)],
  );
  return names.length === 0 ? [] : [labeledText(label, names.join('; '))];
}

function homeNodes({ fact, isProbable, label, place }: PersonPlace): ReadonlyArray<GedcomNode> {
  if (fact != null || !exportTexts.isHome(label)) {
    return [];
  }
  const [year] = YEAR_PATTERN.exec(label) ?? [];
  const note = isProbable === true ? `${label}. ${exportTexts.probableFact}` : label;
  return [
    gedcomNode(
      'RESI',
      '',
      [
        year == null ? [] : [gedcomNode('DATE', year)],
        gedcomNode('PLAC', place),
        gedcomText('NOTE', note),
      ].flat(),
    ),
  ];
}

function lifeNodes(person: Person, sources: SourceList): ReadonlyArray<GedcomNode> {
  const { baptism, baptismProof, birth, death, id, isDeceased, shortBirth, shortDeath } = person;
  const shared = { owners: [id], person };
  const events = [
    {
      ...shared,
      card: shortBirth,
      fact: LifeFact.BIRTH,
      proof: factSource(person, LifeFact.BIRTH),
      tag: 'BIRT',
      text: birth ?? detailText(person, LifeFact.BIRTH),
    },
    {
      ...shared,
      fact: LifeFact.BAPTISM,
      proof: baptismProof,
      tag: 'BAPM',
      text: baptism ?? detailText(person, LifeFact.BAPTISM),
    },
    {
      ...shared,
      card: shortDeath,
      fact: LifeFact.DEATH,
      proof: factSource(person, LifeFact.DEATH),
      tag: 'DEAT',
      text: death ?? detailText(person, LifeFact.DEATH),
    },
    { ...shared, fact: LifeFact.BURIAL, tag: 'BURI', text: detailText(person, LifeFact.BURIAL) },
  ];
  const nodes = events.flatMap((event) => eventNodes(event, sources));
  const isDeathWritten = nodes.some(({ tag }) => tag === 'DEAT');
  return isDeceased === true && !isDeathWritten ? [...nodes, gedcomNode('DEAT', 'Y')] : nodes;
}

function nameNode(person: Person): GedcomNode {
  const { isPlaceholder, name } = person;
  const { givenName, surname: lastSurname } = splitName(person);
  const surnames = isPlaceholder === true ? lastSurname : name.slice(givenName.length).trim();
  const suffix = surnames.endsWith(` ${cardCopy.juniorSuffix}`) ? cardCopy.juniorSuffix : '';
  const surname = surnames.slice(0, surnames.length - suffix.length).trim();
  const written = [givenName, surname.length === 0 ? [] : `/${surname}/`, suffix].flat().join(' ');
  return gedcomNode(
    'NAME',
    written,
    [
      gedcomNode('GIVN', givenName),
      surname.length === 0 ? [] : gedcomNode('SURN', surname),
      suffix.length === 0 ? [] : gedcomNode('NSFX', suffix),
    ].flat(),
  );
}

function notesOf(person: Person, couples: ReadonlyArray<Couple>): ReadonlyArray<string> {
  const { details = [], id, isMotherUndisclosed, isPlaceholder, links, notes } = person;
  const { places = [], registry, searchNames = [] } = person;
  const level = parentageLevel(id);
  const siblings = siblingsWithoutParents(id).map((sibling) => personOf(sibling).name);
  const written = new Set(couples.map((couple) => marriageOf(couple)?.text));
  return [
    level == null ? [] : parentageText(level),
    isPlaceholder === true ? exportTexts.placeholderName : [],
    isMotherUndisclosed === true ? exportTexts.undisclosedMother : [],
    registry == null ? [] : labeledText(panelCopy.registry, registry),
    searchNames.length === 0 ? [] : labeledText(exportTexts.searchNames, searchNames.join('; ')),
    outsiderTexts(person),
    siblings.length === 0 ? [] : labeledText(exportTexts.siblings, siblings.join('; ')),
    toldMarriages(id).flatMap(({ text }) =>
      written.has(text) ? [] : [labeledText(panelCopy.marriage, text)],
    ),
    details.flatMap(({ fact, label, text }) =>
      fact == null || (factsInRecord.has(fact) && !isToldInEvent(person, fact))
        ? [labeledText(label, text)]
        : [],
    ),
    places.flatMap(({ fact, label, place }) =>
      fact == null && !exportTexts.isHome(label) ? [labeledText(label, place)] : [],
    ),
    notes,
    links.flatMap((link) => (isProfile(link) ? [`${link.title}\n${link.address}`] : [])),
  ].flat();
}

function isToldInEvent({ baptism, birth, death }: Person, fact: LifeFact): boolean {
  const written = new Map([
    [LifeFact.BAPTISM, baptism],
    [LifeFact.BIRTH, birth],
    [LifeFact.DEATH, death],
  ]);
  return written.get(fact) == null;
}

function occupationNodes({ label, text }: PersonDetail): ReadonlyArray<GedcomNode> {
  const occupation = text.replace(ASIDE_PATTERN, '');
  return exportTexts.isOccupation(label) && occupation.length <= LONGEST_OCCUPATION_LENGTH
    ? [gedcomNode('OCCU', occupation, dateNodes(label))]
    : [];
}

function dateNodes(label: string): ReadonlyArray<GedcomNode> {
  const [year] = YEAR_PATTERN.exec(label) ?? [];
  return year == null ? [] : [gedcomNode('DATE', gedcomDate({ card: year }))];
}

function parentsNode(id: string, couple: Couple): GedcomNode {
  const level = parentageLevel(id);
  const status = level == null ? null : statusOf(level);
  const children = status == null ? [] : [gedcomNode('STAT', status)];
  return { ...gedcomPointer('FAMC', couple.id), children };
}

function sexTag({ sex }: Person): string {
  return sex == null ? UNKNOWN_SEX_TAG : sexTags[sex];
}

function statusOf(level: LinkLevel): string | null {
  switch (level) {
    case LinkLevel.DOCUMENT:
      return 'proven';
    case LinkLevel.FAMILY:
      return null;
    case LinkLevel.PROBABLE:
    case LinkLevel.VERY_PROBABLE:
      return 'challenged';
  }
}

export type RecordLinks = {
  couples: ReadonlyArray<Couple>;
  hypothesisIds: ReadonlyArray<string>;
  personIds: ReadonlyMap<string, string>;
  recordId: string;
};
