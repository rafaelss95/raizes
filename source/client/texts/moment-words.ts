const { source: DATE } = /(?:(?:\d{1,2}\/)?\d{1,2}\/|\p{L}+(?:\/| de ))?\d{4}(?![\d.])/u;
const { source: DAY } = /\d{1,2}/u;
const { source: FULL_DATE } = /\d{1,2}\/\d{1,2}\/\d{4}/u;
export const momentWords = {
  afterPattern: new RegExp(`^(?:depois de|a partir de|após) (?<date>${DATE})`, 'iu'),
  aroundPattern: new RegExp(String.raw`^(?:por volta de |cerca de |c\. ?|~)(?<date>${DATE})`, 'iu'),
  beforePattern: new RegExp(`^(?:antes de|até) (?<date>${DATE})`, 'iu'),
  betweenPattern: new RegExp(
    String.raw`^(?:entre )?(?:(?<day>${DAY})|(?<date>${DATE})) (?:e|ou) (?<last>${DATE})`,
    'iu',
  ),
  datePattern:
    /^(?:(?:(?<day>\d{1,2})\/)?(?<month>\d{1,2})\/|(?<name>\p{L}+)(?:\/| de ))?(?<year>\d{4})$/u,
  decadePattern: /^década de (?<date>\d{4})/iu,
  exactPattern: new RegExp(`^(?:em |.*\\bem (?=${FULL_DATE}))?(?<date>${DATE})`, 'iu'),
  orAfterPattern: new RegExp(`^(?:em )?(?<date>${DATE}) ou depois`, 'iu'),
  orBeforePattern: new RegExp(`^(?:em )?(?<date>${DATE}) ou antes`, 'iu'),
} as const;
