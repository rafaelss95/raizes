import { expect, test } from 'vitest';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import { gedcomFile } from '#source/client/export/gedcom-file';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof, RelationshipKind } from '#source/client/family/family-types';
import { exportTexts } from '#source/client/texts/export-texts';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const COUPLE_COUNT = 4;
const DEATH_PATTERN = /1 DEAT.*?(?=\n1 )/su;
const NAME_PATTERN = /^1 NAME .+$/mu;
const STATUS_PATTERN = /2 STAT \w+/u;
const RECORD_START_PATTERN = /\r\n(?=0 )/u;

function changedPerson(person: Person, changes: Partial<Person> = {}): Person {
  return { ...person, ...changes };
}

function firstMatch(pattern: RegExp, text: string): string | null {
  const [match = null] = pattern.exec(text) ?? [];
  return match;
}

function recordOf(records: ReadonlyArray<string>, text: string): string {
  return records.find((record) => record.includes(text)) ?? '';
}

function recordsWith(
  changes: Readonly<Record<string, Partial<Person>>>,
  rest: Partial<Family> = {},
): ReadonlyArray<string> {
  setFamily({
    ...sceneFamily,
    people: sceneFamily.people.map((person) => changedPerson(person, changes[person.id])),
    ...rest,
  });
  return gedcomFile('tree.ged', new Date('2026-12-30T12:00:00'))
    .split(RECORD_START_PATTERN)
    .map((record) => record.replaceAll('\r\n', '\n'));
}

function documentOf(changes: Partial<FamilyDocument>): FamilyDocument {
  return { ...sampleDocument, ownerIds: ['grandfather'], people: [], ...changes };
}

test('starts with the version of the format and ends with the trailer', () => {
  const records = recordsWith({});
  const [head] = records;
  expect(head).toContain('1 GEDC\n2 VERS 5.5.1\n2 FORM LINEAGE-LINKED\n1 CHAR UTF-8');
  expect(head).toContain('1 SUBM @U1@');
  expect(records.at(-1)).toBe('0 TRLR\n');
});

test('points only to records of the file', () => {
  const text = recordsWith({}).join('\n');
  const ids = new Set([...text.matchAll(/^0 @(\w+)@/gmu)].map(([, id]) => id));
  const pointers = [...text.matchAll(/^[1-9] \w+ @(\w+)@$/gmu)].map(([, id]) => id);
  expect(pointers.filter((id) => !ids.has(id))).toStrictEqual([]);
});

test('splits the name and keeps a suffix out of the surname', () => {
  const names = recordsWith({}).map((record) => firstMatch(NAME_PATTERN, record));
  expect(names).toContain('1 NAME Ana Clara /do Bosque Lago/');
  expect(names).toContain('1 NAME Gil /Lago/ Filho');
});

test('marks who is alive as confidential', () => {
  const records = recordsWith({});
  expect(recordOf(records, 'NAME Gil')).not.toContain('RESN');
  expect(recordOf(records, 'NAME Ana Clara')).toContain('1 RESN confidential');
});

test.each([
  [Proof.CERTIFICATE, '2 STAT proven', 'Parentesco: confirmado por documento.'],
  [Proof.PROBABLE, '2 STAT challenged', 'Parentesco: provável.'],
  [Proof.BOOK, '2 STAT challenged', 'Parentesco: provável.'],
  [Proof.FAMILY, null, 'Parentesco: confirmado pela família.'],
])('says how sure the parents are for %s', (parentageProof, status, note) => {
  const record = recordOf(recordsWith({ child: { parentageProof } }), 'NAME Ana Clara');
  expect(record).toContain(`1 NOTE ${note}`);
  expect(firstMatch(STATUS_PATTERN, record)).toBe(status);
});

test.each([
  [Proof.CERTIFICATE, '3'],
  [Proof.DOCUMENT, '3'],
  [Proof.ORIGINAL, '3'],
  [Proof.INDEXED, '2'],
  [Proof.BOOK, '1'],
  [Proof.FAMILY, '1'],
  [Proof.PROBABLE, '1'],
])('gives a death told by %s the quality %s', (deathProof, quality) => {
  const death = '03/04/1999, Porto (shelf 7)';
  const record = recordOf(recordsWith({ grandfather: { death, deathProof } }), 'NAME Gil');
  expect(record).toContain(`3 PAGE shelf 7\n3 QUAY ${quality}`);
});

test('never writes a fact of a probable place as proven', () => {
  const record = recordOf(
    recordsWith({
      grandfather: {
        baptism: '05/02/1930, Porto',
        baptismProof: Proof.ORIGINAL,
        places: [
          { fact: LifeFact.BAPTISM, isProbable: true, label: 'Batismo', place: 'Porto' },
          { fact: LifeFact.BAPTISM, label: 'Batismo', place: 'Vale' },
        ],
      },
    }),
    'NAME Gil',
  );
  expect(record).toContain('1 BAPM\n2 DATE INT 5 FEB 1930 (provável)\n2 PLAC Porto');
  expect(record).toContain(exportTexts.probableFact);
  expect(record).toContain('Também neste lugar: Vale');
  expect(record).not.toContain('QUAY 3');
});

test('cites the document of the fact, and a clue never proves it', () => {
  const documents = [
    documentOf({ id: 'one', kind: 'Óbito', title: 'Record of Gil', year: '1999' }),
    documentOf({ id: 'other', kind: 'Óbito', title: 'Record of another', year: '1950' }),
    documentOf({ id: 'clue', isClue: true, kind: 'Óbito', title: 'Clue', year: '1999' }),
  ];
  const deceased = { death: '03/04/1999', deathProof: Proof.ORIGINAL };
  const records = recordsWith({ grandfather: deceased }, { documents });
  const death = firstMatch(DEATH_PATTERN, recordOf(records, 'NAME Gil'));
  expect(death).toContain('2 SOUR @S1@\n3 QUAY 3');
  expect(death).not.toContain('@S2@');
  expect(death).toContain('2 SOUR @S3@\n3 QUAY 0\n3 NOTE Pista');
  expect(recordOf(records, 'TITL Record of Gil')).toContain('1 TITL Record of Gil (1999)');
});

test('writes a document as a source, with its text', () => {
  const record = recordOf(recordsWith({}), 'TITL Sample book');
  expect(record).toContain('1 PUBL Sample shelf\n2 CONT https://www.familysearch.org/sample');
  expect(record).toContain('1 TEXT First Gil & line-\n2 CONT Second line');
  expect(record).toContain('1 NOTE Resumo: Sample text');
});

test('writes the sources and the links of a person', () => {
  const records = recordsWith({
    aunt: {
      links: [
        { address: 'https://example.test/tree/person/one', title: 'Profile' },
        { address: 'https://example.test/record', title: 'Record' },
      ],
      sources: ['Ana', 'Shelf 9'],
    },
  });
  expect(recordOf(records, 'NAME Eva')).toContain('1 NOTE Profile\n2 CONT https://example.test/');
  expect(recordOf(records, 'TITL Relato da família: Ana')).not.toBe('');
  expect(recordOf(records, 'TITL Shelf 9')).not.toBe('');
  expect(recordOf(records, 'TITL Record')).toContain('1 PUBL https://example.test/record');
});

test('cites a record of an index for who is in it', () => {
  const record = { address: 'https://example.test/index', id: 'index', kind: 'Batismo' };
  const indexRecords = [
    { ...record, location: '', ownerIds: ['aunt'], people: [], title: 'Index page', year: '1950' },
  ];
  const records = recordsWith({}, { indexRecords });
  const pointer = firstMatch(/@S\d+@/u, recordOf(records, 'TITL Index page'));
  expect(recordOf(records, 'NAME Eva')).toContain(`1 SOUR ${pointer}`);
  expect(recordOf(records, 'NAME Gil')).not.toContain(`1 SOUR ${pointer}`);
});

test('writes each couple once, with the children and the marriage', () => {
  const marriage = '05/06/1950, Porto';
  const told = { marriage, marriageProof: Proof.CERTIFICATE };
  const records = recordsWith({ grandfather: told, grandmother: { marriage } });
  const couples = records.filter((record) => record.includes(' FAM\n'));
  expect(couples).toHaveLength(COUPLE_COUNT);
  const couple = recordOf(couples, 'MARR');
  expect(couple).toContain('1 HUSB @I8@\n1 WIFE @I9@\n1 CHIL @I2@\n1 MARR\n2 DATE 5 JUN 1950');
  expect(couple).toContain('3 QUAY 3');
  expect(recordOf(couples, exportTexts.formerCouple)).toContain('1 HUSB @I2@\n1 WIFE @I3@');
  expect(recordOf(couples, exportTexts.partners)).toContain('1 HUSB @I7@\n1 WIFE @I6@');
});

test('writes the marriage with someone who has no page', () => {
  const kind = RelationshipKind.SPOUSE;
  const relationships = [
    {
      date: '1948',
      documentIds: ['book'],
      end: 'She died in 1949.',
      kind,
      name: 'Zilda Lago',
      note: 'Only in a book.',
      otherChildren: ['Yara'],
      place: 'Porto',
      proof: Proof.PROBABLE,
    },
    { end: 'He died first.', kind, partnerId: 'grandmother' },
  ];
  const records = recordsWith({
    grandfather: { relationships },
    mother: { relationships: [{ kind, name: 'Z' }] },
  });
  const record = recordOf(records, 'Zilda Lago');
  expect(record).toContain('1 HUSB');
  expect(record).not.toContain('1 WIFE');
  expect(record).toContain('1 MARR\n2 DATE INT 1948 (provável)\n2 PLAC Porto\n2 SOUR');
  expect(record).toContain('1 NOTE Como terminou: she died in 1949.');
  expect(record).toContain('1 NOTE Também nos documentos: Yara');
  expect(recordOf(records, 'he died first.')).toContain('1 WIFE');
  expect(recordOf(records, `${exportTexts.partnerName}: Z.`)).toContain('1 WIFE');
});

test('writes a union outside the tree as an event, not as a marriage', () => {
  const relationships = [
    { date: '1948', kind: RelationshipKind.COMPANION, name: 'Zilda Lago' },
    { kind: RelationshipKind.FORMER_SPOUSE, name: 'Yara Lago' },
  ];
  const records = recordsWith({ grandfather: { relationships } });
  const union = recordOf(records, `${exportTexts.outsideUnion}: Zilda Lago.`);
  expect(union).toContain(`1 EVEN\n2 TYPE ${exportTexts.union}\n2 DATE 1948`);
  expect(union).toContain(`1 NOTE ${exportTexts.partners}`);
  expect(union).not.toContain('MARR');
  expect(recordOf(records, 'Yara Lago')).toContain(`1 NOTE ${exportTexts.formerCouple}`);
});

test('keeps in a note a marriage that belongs to no known couple', () => {
  const text = '07/08/1960, Vale';
  const details = [{ fact: LifeFact.LATER_MARRIAGE, label: 'Casamento', text }];
  const records = recordsWith({ father: { details } });
  expect(recordOf(records, 'NAME Beto')).toContain(`1 NOTE Casamento: ${text}`);
  expect(records.some((record) => record.includes('1 MARR'))).toBe(false);
});

test('keeps apart the parent who is known alone', () => {
  const records = recordsWith({ half: { mother: 'nobody' } });
  expect(recordOf(records, '1 CHIL @I5@')).toMatch(/FAM\n1 HUSB @I2@\n1 CHIL @I5@$/u);
});

test('writes homes, work, and the other details of a person', () => {
  const record = recordOf(
    recordsWith({
      grandfather: {
        death: '03/04/1999',
        details: [
          { label: 'Profissão em 1950', text: 'Farmer (shelf 3)' },
          { fact: LifeFact.BURIAL, label: 'Sepultamento', text: '04/04/1999' },
          { fact: LifeFact.DEATH, label: 'Óbito', text: 'At home' },
        ],
        places: [
          { label: 'Residência em 1950', place: 'Vale' },
          { isProbable: true, label: 'Morava em', place: 'Porto' },
          { label: 'Estado de origem', place: 'Ilha' },
        ],
      },
    }),
    'NAME Gil',
  );
  expect(record).toContain('1 OCCU Farmer\n2 DATE 1950');
  expect(record).toContain('1 BURI\n2 DATE 4 APR 1999');
  expect(record).toContain('1 RESI\n2 DATE 1950\n2 PLAC Vale');
  expect(record).toContain(`2 PLAC Porto\n2 NOTE Morava em. ${exportTexts.probableFact}`);
  expect(record).toContain('1 NOTE Estado de origem: Ilha');
  expect(record).toContain('1 NOTE Óbito: At home');
});

test('writes what is still open about a person', () => {
  const records = recordsWith({
    aunt: {
      isDeceased: true,
      isMotherUndisclosed: true,
      registry: 'Eva Serra',
      searchNames: ['Eva B.'],
      siblings: ['mother'],
    },
    companion: { isPlaceholder: true, name: 'Child 2 Serra (to confirm)' },
  });
  const aunt = recordOf(records, 'NAME Eva');
  expect(aunt).toContain('1 DEAT Y');
  expect(aunt).toContain(exportTexts.undisclosedMother);
  expect(aunt).toContain('1 NOTE Registro: Eva Serra');
  expect(aunt).toContain(`${exportTexts.searchNames}: Eva B.`);
  expect(aunt).toContain(`${exportTexts.siblings}: Clara do Bosque`);
  expect(recordOf(records, 'NAME Child 2 /Serra/')).toContain(exportTexts.placeholderName);
});

test('writes a hypothesis as an open note of its people', () => {
  const hypothesis = {
    badge: 'Clue',
    bodyHtml: '<p>See <a href="https://example.test/one">the record</a>.</p>',
    branch: 'Lago',
    id: 'one',
    isClue: true,
    personIds: ['grandfather'],
    title: 'Origin',
  };
  const records = recordsWith({}, { hypotheses: [hypothesis] });
  expect(recordOf(records, 'NAME Gil')).toContain('1 NOTE @N1@');
  expect(recordOf(records, '0 @N1@ NOTE')).toBe(
    '0 @N1@ NOTE Hipótese em aberto, ainda sem prova (Clue): Origin\n1 CONT See the record: https://example.test/one.',
  );
});

test('points to a godparent of the tree and notes the others', () => {
  const godparents = [{ note: 'Uncle.', personId: 'aunt' }, { name: 'Rui Porto' }];
  const record = recordOf(recordsWith({ child: { godparents } }), 'NAME Ana Clara');
  expect(record).toMatch(/1 ASSO @I\d+@\n2 RELA Godparent\n2 NOTE Uncle\./u);
  expect(record).toContain(`1 NOTE ${godparentTexts.godparents}: Rui Porto`);
});

test('cites a document once, and writes the address of a page outside the site', () => {
  const page = { address: 'https://books.test/2', text: 'Book, page 2' };
  const documents = [
    documentOf({ id: 'one', title: 'Record of Gil', year: '1999' }),
    documentOf({ id: 'two', ownerIds: [], title: 'Record of Nico', year: '1950' }),
  ];
  const sources = ['Record of Gil, 1999', 'Record of Nico, 1950', page.text];
  const records = recordsWith({ grandfather: { sources } }, { documents, sourcePages: [page] });
  const record = recordOf(records, 'NAME Gil');
  expect(record.match(/^1 SOUR /gmu)).toHaveLength(sources.length);
  expect(recordOf(records, `TITL ${page.text}`)).toContain(`1 PUBL ${page.address}`);
});
