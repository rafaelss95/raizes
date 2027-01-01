const HEALTH_PATTERN =
  /\bcausas? d[ae] (?:morte|óbito)|\bdoen[çt]|\benferm|\bmol[ée]stia|\bfebres?\b|\btubercul|\bc[âa]ncer|\bpneumon|\bcard[ií]ac|\binfarto|\bvar[íi]ola|\bhansen|\blepra|\bsanat[óo]rio|\bhospital|\bsuic[íi]d/iu;
const PART_PATTERN = /(?<=[,.;])\s+/u;

export function withoutHealth(text: string): string {
  return text
    .split(PART_PATTERN)
    .filter((part) => !HEALTH_PATTERN.test(part))
    .join(' ');
}
