import { pageCopy } from '#source/client/texts/page-texts';

const HOME_PATH = '/';
const ICON_TYPE = 'image/png';
export const MANIFEST_FILE = 'manifest.webmanifest';

export function webManifest(background: string): string {
  return JSON.stringify({
    background_color: background,
    display: 'standalone',
    icons: [
      { sizes: '192x192', src: '/icons/icon-192.png', type: ICON_TYPE },
      { sizes: '512x512', src: '/icons/icon-512.png', type: ICON_TYPE },
    ],
    id: HOME_PATH,
    lang: 'pt-BR',
    name: pageCopy.siteName,
    scope: HOME_PATH,
    short_name: pageCopy.siteName,
    start_url: HOME_PATH,
    theme_color: background,
  });
}
