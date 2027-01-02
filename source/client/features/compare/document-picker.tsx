import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { PickerGroup as PickedGroup } from '#source/client/scenes/compare/compare-candidates';
import {
  PickerGroup,
  PickerNothing,
  PickerSheet,
} from '#source/client/design-system/compare-choices';
import { GrowingList } from '#source/client/design-system/growing-list';
import { SearchField } from '#source/client/design-system/search-field';
import { DocumentCard } from '#source/client/features/common/document-card';
import {
  matchingIds,
  pickerGroups,
  refusalOf,
} from '#source/client/scenes/compare/compare-candidates';
import { compareTexts } from '#source/client/texts/compare-texts';

export function DocumentPicker({ onBack, onChoose, otherId }: DocumentPickerProps): ReactNode {
  const [note, setNote] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const groups = useMemo(() => pickerGroups(otherId), [otherId]);
  const sections = useMemo(() => {
    const documents = groups.flatMap((group) => group.documents);
    const found = matchingIds(documents, searchText);
    const choose = (id: string): void => {
      const refusal = refusalOf(documents, id, otherId);
      if (refusal == null) {
        onChoose(id);
      } else {
        setNote(refusal);
      }
    };
    return groups.map((group) => drawnGroup(group, found, choose));
  }, [groups, onChoose, otherId, searchText]);
  return (
    <PickerSheet
      backLabel={compareTexts.back}
      note={note}
      onBack={onBack}
      search={
        <SearchField
          label={compareTexts.chooseSearch}
          onChange={setSearchText}
          value={searchText}
        />
      }
      title={compareTexts.choose}
    >
      <GrowingList key={searchText} sections={sections} />
      {sections.every(({ rows }) => rows.length === 0) ? (
        <PickerNothing>{compareTexts.nothingFound}</PickerNothing>
      ) : null}
    </PickerSheet>
  );
}

function drawnGroup(
  { documents, title }: PickedGroup,
  found: ReadonlySet<string>,
  onPress: (id: string) => void,
): GrowingSection {
  return {
    frame: (rows) => <PickerGroup title={title}>{rows}</PickerGroup>,
    key: title,
    rows: documents.flatMap((each) =>
      found.has(each.id) ? [(): ReactNode => drawnCard(each, onPress)] : [],
    ),
  };
}

function drawnCard(familyDocument: FamilyDocument, onPress: (id: string) => void): ReactNode {
  const { id } = familyDocument;
  return <DocumentCard familyDocument={familyDocument} key={id} onPress={() => onPress(id)} />;
}

type DocumentPickerProps = {
  onBack: () => void;
  onChoose: (id: string) => void;
  otherId: string | null;
};
