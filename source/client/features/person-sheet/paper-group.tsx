import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { NamedSources } from '#source/client/design-system/fact-parts';
import { PaperList } from '#source/client/design-system/paper-list';
import { DocumentCard } from '#source/client/features/common/document-card';
import { PlainArea } from '#source/client/features/common/glossary-area';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { SourceText } from '#source/client/features/common/source-text';
import { FactOrigins } from '#source/client/features/person-sheet/fact-text';
import { provenFacts } from '#source/client/panel/evidence';
import { papersOf } from '#source/client/panel/person-papers';
import { originalBookText, sourceLinkText } from '#source/client/texts/documents-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function PaperGroup({ person }: PaperGroupProps): ReactNode {
  const { openDocument } = useLinkActions();
  const { documents, links, sources } = papersOf(person);
  const facts = provenFacts(person);
  const count = documents.length + links.length + sources.length;
  return count + facts.length === 0 ? null : (
    <PaperList.Root count={count} title={panelCopy.papers}>
      <PlainArea>
        {facts.map(({ label, origins }, index) => (
          <NamedSources key={`${String(index)} ${label}`} name={label}>
            <FactOrigins origins={origins} />
          </NamedSources>
        ))}
      </PlainArea>
      {documents.map((familyDocument) => (
        <DocumentCard
          familyDocument={familyDocument}
          height={48}
          key={familyDocument.id}
          note={originalBookText(familyDocument.year)}
          onPress={() => openDocument(familyDocument.id)}
        />
      ))}
      {links.map(({ address, title }) => (
        <PaperList.Link
          address={address}
          key={address}
          site={sourceLinkText(address)}
          title={title}
        />
      ))}
      {sources.map((source) => (
        <PaperList.Source key={source}>
          <SourceText source={source} />
        </PaperList.Source>
      ))}
    </PaperList.Root>
  );
}

type PaperGroupProps = { person: Person };
