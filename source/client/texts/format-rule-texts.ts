const { source: DATE } = /(?:(?:\d{1,2}\/\d{1,2}\/|\p{L}+ de )?\d{4})/u;
const { source: DAY_AND_MONTH } = /\d{2}\/\d{2}/u;
export const formatRuleTexts = {
  abbreviationPattern: /\bfls?\. |\b(?:N|Sta|Sto)\. |\bn\. (?=\d)|\d verso\b/u,
  clockPattern: /\b\d{1,2}:\d{2}\b|às 0\d/u,
  factPattern: new RegExp(
    `^(?:(?:(?:a partir de|antes de|até|depois de|por volta de) )?${DATE}|entre ${DATE} e ${DATE}|aniversário em ${DAY_AND_MONTH}|natural d[aeo] \\p{L}[^\\d]*)(?=$|[ ,:])`,
    'iu',
  ),
  orDatePattern: /\d ou (?:antes|depois|de \d|\d)/u,
  placeAlonePattern: /^\p{Lu}[^\d]*$/u,
} as const;
