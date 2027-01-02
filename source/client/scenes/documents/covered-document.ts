import { openWindows, WindowName } from '#source/client/app/open-windows';

export function isCovered(): boolean {
  const names = [...openWindows().keys()];
  return (
    names.includes(WindowName.CORRECTION) ||
    names.includes(WindowName.COMPARE) ||
    names.indexOf(WindowName.GLOSSARY) > names.indexOf(WindowName.DOCUMENT)
  );
}
