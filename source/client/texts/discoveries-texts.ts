import { DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { monthNames } from '#source/client/texts/birthdays-texts';
import { listedText } from '#source/client/texts/stories-texts';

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
} satisfies Record<DiscoveryTab, string>;
export const discoveriesTexts = {
  ageText: (age: number, isApproximate: boolean): string =>
    `${isApproximate ? 'cerca de ' : ''}${age} anos`,
  approximateAge: 'Idade aproximada: falta uma data exata',
  approximateBirth: 'Ano aproximado',
  baptismAgeWarning: 'Idade aproximada: temos a data do batismo, e não a do nascimento',
  baptismAges: (age: number): string => `${age} ou ${age + 1} anos`,
  baptismBirth: 'Ano do batismo: falta a data do nascimento',
  bookAge: 'Provável: a idade vem só de um livro',
  bookBirth: 'Provável: o ano vem só de um livro',
  cities: (count: number, personCount: number): string =>
    `${personCount} pessoas da família estão ligadas a ${count === 1 ? 'ela' : 'cada uma'}.`,
  crimeAbsence: {
    text: 'Nenhum antepassado aparece como autor de um crime nos documentos que lemos.',
    title: 'Até agora, nenhum',
  },
  documentLabel: 'Ver o documento',
  documentsLabel: 'Documentos:',
  life: (name: string, birth: string, death: string): string =>
    `${name} nasceu ${birth} e faleceu ${death}.`,
  marriageCount: (names: string, count: number): string => `${names}, ${count} casamentos`,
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
  peopleLabel: 'Fichas:',
  personLabel: 'Ver a ficha',
  placesSection: 'Nomes e lugares',
  probableAge: 'Provável: falta confirmar uma das datas',
  probableBirth: 'Provável: falta confirmar o ano',
  records: {
    cities: 'Cidade com mais gente da família',
    documentedLife: 'Vida mais longa com as duas datas em documento',
    longestLife: 'Vida mais longa',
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
  title: 'Descobertas',
  titled: (names: string, detail: string): string => `${names}, ${detail}`,
  topics,
  weakKinship: 'Falta um documento que prove o parentesco com a família',
  weakKinshipWithViewer: 'Falta um documento que prove o parentesco com você',
  yearText: (year: number, isApproximate: boolean): string =>
    `${isApproximate ? 'por volta de' : 'em'} ${year}`,
};

export type NameCount = { count: number; name: string };
