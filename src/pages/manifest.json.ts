import type { APIRoute } from 'astro';

import { siteManifest } from '~/config/manifest';

export const GET: APIRoute = () => {
  const { site } = siteManifest;
  return new Response(
    JSON.stringify({
      name: site.name,
      short_name: site.shortName,
      description: site.description,
      start_url: '/',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: `hsl(${site.theme.light.navTheme})`,
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } },
  );
};
