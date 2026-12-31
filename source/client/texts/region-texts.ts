const PREPOSITION_PATTERN = /^(?:de|do|em|no) /u;
const cityWords: Readonly<Record<string, string>> = {
  'de ': 'da cidade de ',
  'do ': 'da cidade do ',
  'em ': 'na cidade de ',
  'no ': 'na cidade do ',
};
const regions: ReadonlyMap<string, Region> = new Map(
  Object.entries({
    AC: { inText: 'no Acre', name: 'Acre' },
    AL: { inText: 'em Alagoas', name: 'Alagoas' },
    AM: { inText: 'no Amazonas', name: 'Amazonas' },
    AP: { inText: 'no Amapá', name: 'Amapá' },
    Alemanha: { inText: 'na Alemanha', name: 'Alemanha' },
    Argentina: { inText: 'na Argentina', name: 'Argentina' },
    BA: { inText: 'na Bahia', name: 'Bahia' },
    CE: { inText: 'no Ceará', name: 'Ceará' },
    DF: { inText: 'no Distrito Federal', name: 'Distrito Federal' },
    ES: { inText: 'no Espírito Santo', name: 'Espírito Santo' },
    Espanha: { inText: 'na Espanha', name: 'Espanha' },
    França: { inText: 'na França', name: 'França' },
    GO: { inText: 'em Goiás', name: 'Goiás' },
    Itália: { inText: 'na Itália', name: 'Itália' },
    MA: { inText: 'no Maranhão', name: 'Maranhão' },
    MG: { inText: 'em Minas Gerais', name: 'Minas Gerais' },
    MS: { inText: 'em Mato Grosso do Sul', name: 'Mato Grosso do Sul' },
    MT: { inText: 'em Mato Grosso', name: 'Mato Grosso' },
    PA: { inText: 'no Pará', name: 'Pará' },
    PB: { inText: 'na Paraíba', name: 'Paraíba' },
    PE: { inText: 'em Pernambuco', name: 'Pernambuco' },
    PI: { inText: 'no Piauí', name: 'Piauí' },
    PR: { inText: 'no Paraná', name: 'Paraná' },
    Portugal: { inText: 'em Portugal', name: 'Portugal' },
    RJ: { inText: 'no Rio de Janeiro', name: 'Rio de Janeiro' },
    RN: { inText: 'no Rio Grande do Norte', name: 'Rio Grande do Norte' },
    RO: { inText: 'em Rondônia', name: 'Rondônia' },
    RR: { inText: 'em Roraima', name: 'Roraima' },
    RS: { inText: 'no Rio Grande do Sul', name: 'Rio Grande do Sul' },
    SC: { inText: 'em Santa Catarina', name: 'Santa Catarina' },
    SE: { inText: 'em Sergipe', name: 'Sergipe' },
    SP: { inText: 'em São Paulo', name: 'São Paulo' },
    TO: { inText: 'no Tocantins', name: 'Tocantins' },
  }),
);
export function cityText(text: string, name: string, region: string): string {
  return regions.get(region)?.name === name
    ? text.replace(PREPOSITION_PATTERN, (preposition) => cityWords[preposition] ?? preposition)
    : text;
}

export function placeText(text: string, region: string): string {
  if (region.length === 0) {
    return text;
  }
  const { inText } = regions.get(region) ?? {};
  return inText == null ? `${text} (${region})` : `${text}, ${inText},`;
}

type Region = { inText: string; name: string };
