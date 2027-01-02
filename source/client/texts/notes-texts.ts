const KIN_PATTERN =
  /^(?:É )?(?:Av[ôó]|Bisav[ôó]|Espos[ao]|Filh[ao]|Irmã|Irmão|Mãe|Marido|Mulher|Net[ao]|Pai)(?: matern[ao]| patern[ao])?(?: mais (?:nov|velh)[ao])?(?: provável)? d[aeo]s? (?<relative>.+)$/su;
const LABEL_PATTERN =
  /^[\p{Lu}][^\s:]*(?: [^\s:.,]+){0,2}: |\b(?:Atenção|Certo|Em dúvida|Falta|Hipótese|Onde procurar|Prováve(?:l|is)): /u;
export const notesTexts = {
  hasLabel: (note: string): boolean => LABEL_PATTERN.test(note),
  kinIn: (note: string): string | null => {
    const { relative = null } = KIN_PATTERN.exec(note)?.groups ?? {};
    return relative;
  },
};
