import type { Person } from '#source/client/family/family-types';
import { DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { DiscoveryTopic, Sex } from '#source/client/family/family-types';
import { monthNames } from '#source/client/texts/birthdays-texts';
import { listedText } from '#source/client/texts/joined-text';
import { windowTitles } from '#source/client/texts/window-titles';

const topics = {
  [DiscoveryTopic.ABROAD]: 'Quem nasceu fora do Brasil',
  [DiscoveryTopic.CRIME]: 'Crimes e prisões',
  [DiscoveryTopic.DISPUTE]: 'Brigas na Justiça',
  [DiscoveryTopic.KIN]: 'Irmãos e casais',
  [DiscoveryTopic.LIFE]: 'Vidas',
  [DiscoveryTopic.NICKNAME]: 'Apelidos',
  [DiscoveryTopic.SLAVERY]: 'Escravidão',
  [DiscoveryTopic.WORK]: 'Trabalho',
} satisfies Record<DiscoveryTopic, string>;
const tabs = {
  [DiscoveryTab.CASES]: 'Casos',
  [DiscoveryTab.RECORDS]: 'Recordes',
  [DiscoveryTab.SLAVERY]: 'Escravidão',
  [DiscoveryTab.WORK]: 'Trabalho',
} satisfies Record<DiscoveryTab, string>;
const militaryRanks = [
  'Coronel',
  'Capitão-mor',
  'Sargento-mor',
  'Capitão',
  'Ajudante',
  'Alferes',
  'Porta-estandarte',
  'Soldado',
];
const EARLIER_PATTERN = /^antes, /iu;
export const discoveriesTexts = {
  ageText: (age: number, isApproximate: boolean): string =>
    `${isApproximate ? 'cerca de ' : ''}${age} anos`,
  approximateAge: 'A idade é aproximada, porque falta uma data exata',
  approximateBirth: 'Ano aproximado',
  approximateMarriage: 'O tempo é aproximado, porque falta uma data exata',
  baptismAgeWarning: 'A idade é aproximada, porque temos a data do batismo, e não a do nascimento',
  baptismAges: (age: number): string => `${age} ou ${age + 1} anos`,
  baptismBirth: 'O ano é o do batismo, porque falta a data do nascimento',
  bookAge: 'A idade vem só de um livro',
  bookBirth: 'O ano vem só de um livro',
  cities: (count: number, personCount: number): string =>
    `${personCount} pessoas da família estão ligadas a ${count === 1 ? 'ela' : 'cada uma'}.`,
  crimeAbsence: {
    text: 'Nenhum antepassado aparece como autor de um crime nos documentos que lemos.',
    title: 'Até agora, nenhum',
  },
  details: {
    bookOffice: 'Só um livro conta isso',
    bookRank: (names: string): string => `Só um livro conta o posto de ${names}`,
    explanation: (text: string): string => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}.`,
    nickname: /^Apelidos?$/u,
    office: /^(?:Cargo|Formação|Obra)/u,
    probableNickname: 'Falta alguém da família confirmar',
    profession: /^Profiss/u,
    rank: /^Posto militar/u,
    ranks: militaryRanks,
    source: (text: string): string => `Fonte: ${text}.`,
    withoutEarlier: (sentence: string): string => sentence.replace(EARLIER_PATTERN, ''),
  },
  documentLabel: 'Ver o documento',
  documentsLabel: 'Documentos:',
  kin: {
    ageGap: 'Maior diferença de idade em um casal',
    bornTogether: (day: string, parents: string): string =>
      `Nasceram em ${day}, filhos de ${parents}. Deviam ser gêmeos.`,
    cousins: 'Casamento entre primos',
    descendants: (names: string): string => `Os dois descendiam de ${names}.`,
    grandchildren: (names: string): string => `Os dois eram netos de ${names}.`,
    relatives: 'Casamento entre parentes',
    sameDay: 'Irmãos nascidos no mesmo dia',
    weakAncestry: 'Falta provar uma das ligações entre os dois',
    weakSiblings: 'Falta provar quem eram os pais',
    weddingAges: (when: string, elder: NamedAge, younger: NamedAge): string => {
      const [elderName, elderAge] = elder;
      const [youngerName, youngerAge] = younger;
      return `Quando casaram, em ${when}, ${elderName} tinha ${elderAge} e ${youngerName}, ${youngerAge}.`;
    },
  },
  life: (name: string, birth: string, death: string): string =>
    `${name} nasceu ${birth} e faleceu ${death}.`,
  marriageCount: (names: string, count: number): string => `${names}, ${count} casamentos`,
  marriageSpan: (start: number, name: string, end: number): string =>
    `Casaram em ${start}. ${name} faleceu em ${end}.`,
  marriageYears: (years: ReadonlyArray<string>): string => `Casou em ${listedText(years)}.`,
  marriedWith: (when: string, partner: string, partnerAge: string | null): string =>
    `Casou em ${when} com ${partner}${partnerAge == null ? '' : `, de ${partnerAge}`}.`,
  monthOf: (month: number, year: number): string => `${monthNames[month - 1] ?? ''} de ${year}`,
  nameCount: (names: string, count: number): string => `${names}, ${count} pessoas`,
  nextNames: (names: ReadonlyArray<NameCount>): string => {
    const told = names.map(({ count, name }) => `${name}, com ${count}`);
    return `Depois ${told.length === 1 ? 'vem' : 'vêm'} ${told.join(', e ')}.`;
  },
  oldestSection: 'Mais antigos',
  otherDocuments: {
    lawsuits: {
      pattern: /processo|queixa|investiga/iu,
      text: 'Citam processos, e ainda não têm um cartão próprio aqui.',
      title: 'Outros documentos sobre processos',
    },
    prisons: {
      pattern: /(?<!\p{Letter})(?:pris(?:ão|ões)|presos?)(?!\p{Letter})/iu,
      text: 'Citam prisões, e ainda não têm um cartão próprio aqui. A pessoa da família pode ser quem prendeu, quem foi preso ou só um parente dele.',
      title: 'Outros documentos sobre prisões',
    },
    slavery: {
      pattern: /escrav/iu,
      text: 'Falam de escravidão, e ainda não têm um texto próprio aqui.',
      title: 'Outros documentos',
    },
  },
  parentsOf: (parents: ReadonlyArray<Person>, names: string, child: string): string => {
    const [only] = parents.length === 1 ? parents : [];
    switch (only?.sex) {
      case Sex.FEMALE:
        return `${names} era a mãe de ${child}.`;
      case Sex.MALE:
        return `${names} era o pai de ${child}.`;
      case undefined:
        return `${names} ${parents.length === 1 ? 'teve' : 'eram os pais de'} ${child}.`;
    }
  },
  peopleCount: (count: number): string => `${count} pessoas`,
  peopleLabel: 'Fichas:',
  personLabel: 'Ver a ficha',
  placesSection: 'Nomes e lugares',
  probableAge: 'Falta confirmar uma das datas',
  probableBirth: 'Falta confirmar o ano',
  probableBirthplace: (names: string): string => `Falta provar onde ${names} nasceu`,
  records: {
    cities: 'Cidade com mais gente da família',
    documentedLife: 'Vida mais longa com as duas datas em documento',
    longestLife: 'Vida mais longa',
    longestMarriage: 'Casamento mais longo',
    mostMarriages: 'Maior número de casamentos',
    names: 'Nome mais comum na família',
    oldestBirth: 'Nascimento mais antigo',
    oldestDocument: 'Documento mais antigo de um antepassado',
    youngestMarriage: 'Casamento com menos idade',
  },
  slaveryIntroduction:
    'As listas de moradores e outros papéis da época registram pessoas escravizadas nas casas de antepassados da família. Aqui estão os nomes que ficaram escritos.',
  tabs,
  tabsLabel: 'Assuntos',
  title: windowTitles.discoveries,
  titled: (names: string, detail: string): string => `${names}, ${detail}`,
  topics,
  weakKinship: 'Falta um documento que prove o parentesco com a família',
  weakKinshipOf: (names: string): string =>
    `Falta um documento que prove o parentesco de ${names} com a família`,
  weakKinshipWithViewer: 'Falta um documento que prove o parentesco com você',
  weakKinshipWithViewerOf: (names: string): string =>
    `Falta um documento que prove o parentesco de ${names} com você`,
  yearText: (year: number, isApproximate: boolean): string =>
    `${isApproximate ? 'por volta de' : 'em'} ${year}`,
};

export type NameCount = { count: number; name: string };

type NamedAge = readonly [name: string, age: string];
