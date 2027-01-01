export function listenToPhotoFile(area: HTMLElement, take: (file: File) => void): void {
  area.addEventListener('change', ({ target }) => {
    const isPhoto = target instanceof HTMLInputElement && target.dataset.element === 'photo-file';
    const [file] = isPhoto ? (target.files ?? []) : [];
    if (file != null) {
      take(file);
    }
  });
}
