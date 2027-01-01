import { KeyPrefix } from '#source/infrastructure/wire-format';

export enum BackupRule {
  FILE = 'file',
  SKIP = 'skip',
  TEXT = 'text',
}

const rules = {
  [KeyPrefix.ACCESS]: BackupRule.TEXT,
  [KeyPrefix.ACCESS_PERSON]: BackupRule.TEXT,
  [KeyPrefix.ACCESS_VISIT]: BackupRule.SKIP,
  [KeyPrefix.ADMINISTRATOR]: BackupRule.TEXT,
  [KeyPrefix.ATTACHMENT]: BackupRule.FILE,
  [KeyPrefix.CALENDAR_LINK]: BackupRule.SKIP,
  [KeyPrefix.EMAIL_NEWS_CHOICE]: BackupRule.TEXT,
  [KeyPrefix.EMAIL_NEWS_TOLD]: BackupRule.TEXT,
  [KeyPrefix.GUEST_FAMILY]: BackupRule.SKIP,
  [KeyPrefix.DOCUMENT_PICTURE]: BackupRule.FILE,
  [KeyPrefix.KEY_CHANGE]: BackupRule.SKIP,
  [KeyPrefix.KEY_SUMMARY]: BackupRule.SKIP,
  [KeyPrefix.NOTIFICATION_MARK]: BackupRule.TEXT,
  [KeyPrefix.PERSON_PHOTO]: BackupRule.FILE,
  [KeyPrefix.RATE]: BackupRule.SKIP,
  [KeyPrefix.RECOLLECTION_REPLY]: BackupRule.TEXT,
  [KeyPrefix.RESEARCH_FIND]: BackupRule.TEXT,
  [KeyPrefix.SETTLED_TREE_ALERT]: BackupRule.TEXT,
  [KeyPrefix.SITE_FAILURE]: BackupRule.SKIP,
  [KeyPrefix.SITE_FAILURE_LIMIT]: BackupRule.SKIP,
  [KeyPrefix.SUGGESTION]: BackupRule.TEXT,
  [KeyPrefix.SUGGESTION_EVENT]: BackupRule.TEXT,
  [KeyPrefix.TOUR]: BackupRule.TEXT,
  [KeyPrefix.TREE_CHANGE]: BackupRule.TEXT,
} satisfies Record<KeyPrefix, BackupRule>;

export function backupRuleOf(key: string): BackupRule {
  const prefix = Object.values(KeyPrefix).find((candidate) => key.startsWith(candidate));
  return prefix == null ? BackupRule.TEXT : rules[prefix];
}
