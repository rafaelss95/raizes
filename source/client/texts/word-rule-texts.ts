export const wordRuleTexts = {
  deathPattern: /(?<!\p{L})morr(?:eram|erem|er|eu|ia|ido)(?!\p{L})/iu,
  oldWordPattern:
    /(?<!\p{L})(?:assentos?|declarantes?|dispensas?|freguesias?|natura(?:is|l) d[aeo]s?|termos? de)(?!\p{L})/iu,
  tellerPattern: /(?<!\p{L})(?:contad|informad)[ao]s? por \p{Lu}/iu,
} as const;
