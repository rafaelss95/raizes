const EMAIL_PATTERN = /^[^\s:@,]+@[^\s:@,]+\.[^\s:@,]+$/u;
const MAXIMUM_EMAIL_LENGTH = 254;

export function normalizedEmail(text: string): string | null {
  const email = text.trim().toLowerCase();
  return email.length <= MAXIMUM_EMAIL_LENGTH && EMAIL_PATTERN.test(email) ? email : null;
}
