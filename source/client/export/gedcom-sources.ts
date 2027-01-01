import type { GedcomNode } from '#source/client/export/gedcom-lines';
import type { FamilyDocument, Person, PersonLink } from '#source/client/family/family-types';
import {
  gedcomNode,
  gedcomPointer,
  gedcomRecord,
  gedcomText,
} from '#source/client/export/gedcom-lines';
import { Quality } from '#source/client/export/source-quality';
import { documentLabel } from '#source/client/family/document-label';
import { family } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { readableDocuments } from '#source/client/family/readable-documents';
import { addressesInSources } from '#source/client/panel/source-links';
import { plainLine } from '#source/client/scenes/book/book-content';
import { exportTexts, generalSourceTitle, toldByText } from '#source/client/texts/export-texts';
import { labeledText } from '#source/client/texts/labeled-text';

const BROKEN_WORD_PATTERN = /~$/u;
const PROFILE_PATTERN = /\/tree\/person\//u;
const TITLED_SOURCE_PATTERN = /[\d(]/u;

export class SourceList {
  readonly #recordByKey = new Map<string, GedcomNode>();

  constructor() {
    for (const document of readableDocuments()) {
      this.#keep(document.id, documentNodes(document));
    }
  }

  documentCitation(document: FamilyDocument, proof: Proof | null = null): GedcomNode {
    const { id, isClue = false } = document;
    const pointer = gedcomPointer('SOUR', this.#keep(id, documentNodes(document)));
    if (isClue) {
      const children = [gedcomNode('QUAY', Quality.CLUE), gedcomText('NOTE', exportTexts.clue)];
      return { ...pointer, children };
    }
    return { ...pointer, children: qualityNodes(proof) };
  }

  generalCitation(proof: Proof, passage: string): GedcomNode {
    const id = this.#keep(`proof ${proof}`, [gedcomText('TITL', generalSourceTitle(proof))]);
    const pageNodes = passage.length === 0 ? [] : [gedcomNode('PAGE', passage)];
    return { ...gedcomPointer('SOUR', id), children: [pageNodes, qualityNodes(proof)].flat() };
  }

  personCitations(person: Person): ReadonlyArray<GedcomNode> {
    const documents = readableDocuments();
    const { sources = [] } = person;
    const cited = addressesInSources(sources);
    const addresses = new Set(documents.map(({ address }) => address));
    const isAbout = ({ ownerIds, people }: FamilyDocument): boolean =>
      [people, ownerIds].flat().includes(person.id);
    return [
      documents.flatMap((document) => (isAbout(document) ? [this.documentCitation(document)] : [])),
      sources.flatMap((source) => {
        const document = documents.find((other) => documentLabel(other) === source);
        if (document == null) {
          return [this.#citation(source, sourceNodes(source))];
        }
        return isAbout(document) ? [] : [this.documentCitation(document)];
      }),
      person.links.flatMap((link) =>
        isProfile(link) || addresses.has(link.address) || cited.has(link.address)
          ? []
          : [this.#citation(link.address, linkNodes(link))],
      ),
    ].flat();
  }

  records(): ReadonlyArray<GedcomNode> {
    return [...this.#recordByKey.values()];
  }

  #citation(key: string, nodes: ReadonlyArray<GedcomNode>): GedcomNode {
    return gedcomPointer('SOUR', this.#keep(key, nodes));
  }

  #keep(key: string, nodes: ReadonlyArray<GedcomNode>): string {
    const id = this.#recordByKey.get(key)?.id ?? `S${String(this.#recordByKey.size + 1)}`;
    if (!this.#recordByKey.has(key)) {
      this.#recordByKey.set(key, gedcomRecord('SOUR', id, nodes));
    }
    return id;
  }
}

export function isProfile({ address }: PersonLink): boolean {
  return PROFILE_PATTERN.test(address);
}

function documentNodes(document: FamilyDocument): ReadonlyArray<GedcomNode> {
  const { address, location, modernText, passages, title, year } = document;
  const lines = passages.flatMap((passage) =>
    passage.lines.map(({ text }) => plainLine(text).replace(BROKEN_WORD_PATTERN, '-')),
  );
  const isDated = year.length === 0 || title.includes(year);
  return [
    gedcomText('TITL', isDated ? title : `${title} (${year})`),
    gedcomText('PUBL', [location, address].filter((text) => text.length > 0).join('\n')),
    lines.length === 0 ? [] : [gedcomText('TEXT', lines.join('\n'))],
    modernText.length === 0
      ? []
      : [gedcomText('NOTE', labeledText(exportTexts.summary, modernText))],
  ].flat();
}

function linkNodes({ address, title }: PersonLink): ReadonlyArray<GedcomNode> {
  return [gedcomText('TITL', title), gedcomText('PUBL', address)];
}

function qualityNodes(proof: Proof | null): ReadonlyArray<GedcomNode> {
  return proof == null ? [] : [gedcomNode('QUAY', qualityOf(proof))];
}

function qualityOf(proof: Proof): Quality {
  switch (proof) {
    case Proof.BOOK:
      return Quality.WEAK;
    case Proof.CERTIFICATE:
    case Proof.DOCUMENT:
      return Quality.PROVEN;
    case Proof.FAMILY:
      return Quality.WEAK;
    case Proof.INDEXED:
      return Quality.INDEXED;
    case Proof.ORIGINAL:
      return Quality.PROVEN;
    case Proof.PROBABLE:
      return Quality.WEAK;
  }
}

function sourceNodes(source: string): ReadonlyArray<GedcomNode> {
  const page = family().sourcePages?.find(({ text }) => text === source);
  return [
    gedcomText('TITL', sourceTitle(source)),
    page == null ? [] : gedcomText('PUBL', page.address),
  ].flat();
}

function sourceTitle(source: string): string {
  return TITLED_SOURCE_PATTERN.test(source) ? source : toldByText(source);
}
