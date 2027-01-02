import type { Scene } from '#tests/screens/scenes';

const MARKS_PATTERN = /[^\w-]+/gu;

export function sceneName({ address, name, role }: Scene): string {
  const words = name ?? address.replaceAll(MARKS_PATTERN, ' ').trim().replaceAll(' ', '-');
  return [role, words.length === 0 ? 'home' : words].filter((part) => part != null).join('-');
}
