import type { StoredFamily } from '#source/family-file/stored-family';
import {
  DiscoveryTopic,
  FamilySide,
  InquiryStepKind,
  ScaleLevel,
  SearchOutcome,
  SubjectKind,
} from '#source/client/family/family-types';
import { screenDocuments } from '#tests/screens/screen-documents';
import { screenPeople } from '#tests/screens/screen-people';

export const screenFamily: StoredFamily = {
  branches: [
    { basePeople: ['line4'], id: 'lago', name: 'Lago', side: FamilySide.FATHER },
    { basePeople: ['line5'], id: 'serra', name: 'da Serra', side: FamilySide.FATHER },
    { basePeople: ['line6'], id: 'bosque', name: 'Bosque', side: FamilySide.MOTHER },
    { basePeople: ['line7'], id: 'vale', name: 'do Vale', side: FamilySide.MOTHER },
  ],
  discoveries: [
    {
      documentIds: ['doc-30'],
      id: 'steamer',
      label: 'Viagem',
      personIds: ['line32', 'line33'],
      text: '{person:line32} e {person:line33} chegaram no vapor Aurora com uma caixa de ferramentas.',
      title: 'A caixa que atravessou o mar',
      topic: DiscoveryTopic.ABROAD,
    },
    {
      documentIds: ['doc-29'],
      id: 'clock',
      label: 'Partilha',
      personIds: ['line22'],
      text: 'O relógio de parede de {person:line22} foi dividido entre cinco herdeiros.',
      title: 'Um relógio para cinco',
      topic: DiscoveryTopic.LIFE,
    },
    {
      account: 'A família conta que ele tocava de ouvido.',
      documentIds: [],
      id: 'band',
      label: 'Apelido',
      personIds: ['line4'],
      text: '{person:line4} era conhecido como Clarinete.',
      title: 'O Clarinete da estação',
      topic: DiscoveryTopic.NICKNAME,
      warning: 'Só a família contou.',
    },
  ],
  documents: screenDocuments,
  hypotheses: [
    {
      bodyHtml: '<p>Um <b>Saul Bosque</b> aparece na lista de 1872 com a mesma idade.</p>',
      id: 'samesaul',
      isClue: true,
      personIds: ['line24'],
      title: 'Era o mesmo Saul da lista?',
    },
    {
      bodyHtml: '<p>O assento de batismo ainda não foi achado.</p>',
      id: 'lostbaptism',
      isClue: false,
      personIds: ['line10'],
      title: 'Onde foi o batismo?',
    },
  ],
  indexRecords: [
    {
      address: 'https://registros.example.test/index-1',
      id: 'indexone',
      kind: 'Óbito',
      location: 'Índice da comarca',
      ownerIds: ['line12'],
      people: ['line12'],
      title: 'Índice de óbitos',
      year: '1961',
    },
  ],
  inquiries: [
    {
      contacts: [{ email: 'arquivo@example.test', name: 'Arquivo da comarca' }],
      cost: 'R$ 40,00',
      id: 'archive',
      institution: 'Arquivo da comarca de Monte Sereno',
      nextStep: 'Esperar a resposta até junho.',
      personIds: ['line10'],
      steps: [
        { date: '2026-04-02', kind: InquiryStepKind.SENT, text: 'Pedido do assento de 1900.' },
        { date: '2026-04-20', kind: InquiryStepKind.RECEIVED, text: 'O arquivo vai procurar.' },
      ],
      topic: 'Assento de batismo',
    },
  ],
  levelChanges: [
    {
      after: ScaleLevel.VERY_PROBABLE,
      before: ScaleLevel.PROBABLE,
      childId: 'line14',
      createdAt: '2026-05-12T12:00:00.000Z',
      parentId: 'line28',
    },
    {
      after: ScaleLevel.VERY_PROBABLE,
      before: ScaleLevel.PROBABLE,
      childId: 'line14',
      createdAt: '2026-05-12T12:00:00.000Z',
      parentId: 'line29',
    },
  ],
  mapAreas: { shore: ['-3950,-1200 120,0 0,-160 -140,20 -60,80'] },
  mapReferences: [
    { name: 'Farol do Norte', position: [-12.9, -38.5], scale: 20 },
    { name: 'Serra Grande', position: [-22.9, -46.2], scale: 60 },
  ],
  meetings: [{ father: 'line2', mother: 'line3', placeId: 'claro', year: '1985' }],
  people: screenPeople,
  places: {
    claro: { name: 'Campo Claro', position: [-22.1, -47.4], state: 'SP' },
    conchas: {
      name: 'Porto das Conchas',
      position: [-13.1, -38.9],
      records: 'Livros da matriz desde 1810.',
      state: 'BA',
    },
    mansa: { name: 'Lagoa Mansa', position: [-23.2, -46.9], state: 'SP' },
    serena: { name: 'Vila Serena', position: [40.6, -8.1], state: 'Portugal' },
    sereno: { name: 'Monte Sereno', position: [-22.5, -46.4], state: 'SP' },
  },
  searches: [
    {
      address: 'https://registros.example.test/search',
      createdAt: '2026-05-10T12:00:00.000Z',
      outcome: SearchOutcome.FOUND,
      personIds: ['line16'],
      place: 'Igreja de Monte Sereno',
      text: 'Achado no livro 1, folha 12.',
      title: 'Livro de batismos',
      years: '1890 a 1900',
    },
    {
      createdAt: '2026-05-08T12:00:00.000Z',
      outcome: SearchOutcome.EMPTY,
      personIds: ['line10'],
      text: 'Nada no livro de 1901.',
    },
  ],
  startPersonId: 'line1',
  surnames: ['Lago', 'Bosque', 'Pomar', 'Campina', 'Penedo'],
  updates: [
    {
      createdAt: '2026-05-18T12:00:00.000Z',
      detail: 'O batismo diz quem foram os padrinhos.',
      id: 'baptismfound',
      subject: { id: 'doc-01', kind: SubjectKind.DOCUMENT },
      title: 'Batismo encontrado em Monte Sereno',
    },
    {
      createdAt: '2026-05-02T12:00:00.000Z',
      id: 'auntadded',
      subject: { id: 'oldaunt', kind: SubjectKind.PERSON },
      title: 'Uma tia nova na árvore',
    },
    { createdAt: '2026-03-02T12:00:00.000Z', id: 'firstnews', title: 'O site ganhou um mapa' },
  ],
};
