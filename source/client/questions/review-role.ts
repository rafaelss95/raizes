export enum ReviewRole {
  READER = 'reader',
  REVIEWER = 'reviewer',
  UNKNOWN = 'unknown',
}

export function isReviewerRole(role: ReviewRole): boolean {
  return role === ReviewRole.REVIEWER;
}
