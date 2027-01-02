const DATE = String.raw`(?:(?:\d\d?\/)?\d\d?\/|\p{L}+(?:\/| de ))?\d\d\d\d(?![\d.])`;
const DAY_OF_MONTH = String.raw`\d\d?\/\d\d?\/\d\d\d\d`;
export const momentWords = {
  afterPattern: new RegExp(`^(?:depois de|a partir de|após) (?<date>${DATE})`, 'iu'),
  aroundPattern: new RegExp(String.raw`^(?:por volta de |cerca de |c\. ?|~)(?<date>${DATE})`, 'iu'),
  beforePattern: new RegExp(`^(?:antes de|até) (?<date>${DATE})`, 'iu'),
  betweenPattern: new RegExp(
    String.raw`^(?:entre )?(?:(?<day>\d\d?)|(?<date>${DATE})) (?:e|ou) (?<last>${DATE})`,
    'iu',
  ),
  datePattern:
    /^(?:(?:(?<day>\d\d?)\/)?(?<month>\d\d?)\/|(?<name>\p{L}+)(?:\/| de ))?(?<year>\d\d\d\d)$/u,
  decadePattern: /^década de (?<date>\d\d\d\d)/iu,
  exactPattern: new RegExp(`^(?:em |.*\\bem (?=${DAY_OF_MONTH}))?(?<date>${DATE})`, 'iu'),
  orAfterPattern: new RegExp(`^(?:em )?(?<date>${DATE}) ou depois`, 'iu'),
  orBeforePattern: new RegExp(`^(?:em )?(?<date>${DATE}) ou antes`, 'iu'),
} as const;
