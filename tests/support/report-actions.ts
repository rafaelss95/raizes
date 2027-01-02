import { vi } from 'vitest';

export const reportActions = {
  onOpenDocument: vi.fn<(id: string) => void>(),
  onOpenPerson: vi.fn<(id: string) => void>(),
  onOpenSheet: vi.fn<(couple: string) => void>(),
};
