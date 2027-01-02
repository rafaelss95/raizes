const DATE = String.raw`(?:(?:\d\d?\/\d\d?\/|\p{L}+ de )?\d\d\d\d)`;
export const formatRuleTexts = {
  abbreviationPattern: /\bfls?\. |\b(?:N|Sta|Sto)\. |\bn\. (?=\d)|\d verso\b/u,
  clockPattern: /\b\d\d?:\d\d\b|às 0\d/u,
  factPattern: new RegExp(
    `^(?:(?:(?:a partir de|antes de|até|depois de|por volta de) )?${DATE}|entre ${DATE} e ${DATE}|aniversário em \\d\\d/\\d\\d|natural d[aeo] \\p{L}[^\\d]*)(?=$|[ ,:])`,
    'iu',
  ),
  orDatePattern: /\d ou (?:antes|depois|de \d|\d)/u,
  placeAlonePattern: /^\p{Lu}[^\d]*$/u,
} as const;
