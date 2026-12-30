import { APP_QUERY } from '#source/client/app/installed-app';

export const APP_START = `(() => { if (matchMedia('${APP_QUERY}').matches) { document.querySelector('meta[name="viewport"]').content += ', viewport-fit=cover'; } })();`;
