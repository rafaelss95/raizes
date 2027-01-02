const DATE_PART_LENGTH = 2;

export function dayKey(date: Date): string {
  const day = String(date.getDate()).padStart(DATE_PART_LENGTH, '0');
  const month = String(date.getMonth() + 1).padStart(DATE_PART_LENGTH, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}
