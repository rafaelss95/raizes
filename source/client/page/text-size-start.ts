import { StorageKey } from '#source/client/app/browser-storage';
import { TextSize } from '#source/client/page/text-size';

const DEVICE_FONT = '-apple-system-body';
const USUAL_DEVICE_PIXELS = 17;
const LARGE_RATIO = 1.1;
const LARGEST_RATIO = 1.22;
export const TEXT_SIZE_START = `(() => { const root = document.documentElement; let size = null; try { size = localStorage.getItem('${StorageKey.TEXT_SIZE}'); } catch {} if (!${JSON.stringify(Object.values(TextSize))}.includes(size)) { root.style.font = '${DEVICE_FONT}'; const ratio = root.style.font === '' ? 1 : parseFloat(getComputedStyle(root).fontSize) / ${USUAL_DEVICE_PIXELS}; root.style.font = ''; size = ratio >= ${LARGEST_RATIO} ? '${TextSize.LARGEST}' : ratio >= ${LARGE_RATIO} ? '${TextSize.LARGE}' : '${TextSize.NORMAL}'; } root.dataset.textSize = size; })();`;
