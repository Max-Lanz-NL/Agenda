import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Morwin Agenda', short_name: 'Morwin Agenda', lang: 'nl',
    description: 'Je agenda, rooster en taken op één plek.',
    start_url: '/', scope: '/', display: 'standalone',
    background_color: '#f7f4fd', theme_color: '#281b3d',
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
