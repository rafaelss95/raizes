const DIVISOR = 4_294_967_296;
const FIRST_FACTOR = 3_432_918_353;
const FIRST_HASH = 1_779_033_703;
const INDEX_FACTOR = 2_654_435_761;
const LAST_FACTOR = 3_266_489_909;
const MIDDLE_FACTOR = 2_246_822_507;

export function seededNoise(seed: string, index: number): number {
  let hash = FIRST_HASH ^ index;
  for (let position = 0; position < seed.length; position += 1) {
    hash = Math.imul(hash ^ (seed.codePointAt(position) ?? 0), FIRST_FACTOR);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (index * INDEX_FACTOR), MIDDLE_FACTOR);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, LAST_FACTOR);
  hash ^= hash >>> 16;
  return (hash >>> 0) / DIVISOR;
}
