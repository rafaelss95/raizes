import type {
  Discovery,
  DiscoveryTopic,
  Family,
  FamilyDocument,
} from '#source/client/family/family-types';
import { RecordName, Sex } from '#source/client/family/family-types';
import { panelCopy } from '#source/client/texts/panel-texts';
import { storyFamilyWith } from '#tests/support/story-family';

export function discoveryFamilyWith(changes: Partial<Family> = {}): Family {
  return {
    ...storyFamilyWith({
      bride: { baptism: '01/02/1868', birth: 'Por volta de 1868', shortBirth: 'n. ~1868' },
      founder: { birth: '05/06/1800', death: '01/01/1890', sex: Sex.MALE },
      traveler: { death: '05/06/1920' },
    }),
    documents: [
      documentOf('wedding', '1880', ['traveler', 'bride']),
      documentOf('list', '1820', ['founder']),
      documentOf('other-list', '1825', ['founder']),
    ],
    ...changes,
  };
}

export function discoveryOf(topic: DiscoveryTopic, changes: Partial<Discovery> = {}): Discovery {
  return {
    documentIds: [],
    id: topic,
    label: 'Label',
    personIds: ['founder'],
    text: `About ${topic}`,
    title: `Title of ${topic}`,
    topic,
    ...changes,
  };
}

export const youngestRemark = {
  record: RecordName.YOUNGEST_MARRIAGE,
  subjectId: 'bride',
  text: 'A remark.',
  warning: 'Another age',
};

function documentOf(id: string, year: string, ownerIds: ReadonlyArray<string>): FamilyDocument {
  return {
    address: id,
    id,
    kind: panelCopy.marriage,
    location: 'North',
    modernText: '',
    ownerIds,
    passages: [],
    people: ownerIds,
    sheets: [],
    thumbnail: '',
    title: `Page ${id}`,
    year,
  };
}
