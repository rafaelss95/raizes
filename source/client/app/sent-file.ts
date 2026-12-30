const GIVEN_UP = 'AbortError';

export function canSendFile(file: File): boolean {
  return 'canShare' in navigator && navigator.canShare({ files: [file] });
}

export async function sendFile(file: File, details: ShareData = {}): Promise<void> {
  try {
    await navigator.share({ ...details, files: [file] });
  } catch (error) {
    const isGivenUp = error instanceof DOMException && error.name === GIVEN_UP;
    if (!isGivenUp) {
      throw error;
    }
  }
}
