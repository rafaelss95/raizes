export function tellerPattern(names: string): RegExp {
  return new RegExp(`(?<=^|nformad[ao] por |(?:${names}) e )(?:${names})(?=$|[).,;:]| e )`, 'gu');
}
