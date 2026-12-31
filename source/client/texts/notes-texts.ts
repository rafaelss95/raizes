const KIN_PATTERN =
  /^(?:É )?(?:Av[ôó]|Bisav[ôó]|Espos[ao]|Filh[ao]|Irmã|Irmão|Mãe|Marido|Mulher|Net[ao]|Pai)(?: matern[ao]| patern[ao])?(?: mais (?:nov|velh)[ao])?(?: provável)? d[aeo]s? (?<relative>.+)$/su;
export const notesTexts = {
  kinIn: (note: string): string | null => {
    const { relative = null } = KIN_PATTERN.exec(note)?.groups ?? {};
    return relative;
  },
};
