import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Agenda', description: 'Jouw week in overzicht', applicationName: 'Agenda', appleWebApp: { capable: true, title: 'Agenda', statusBarStyle: 'default' }, icons: { apple: '/icon-180.png', icon: '/icon-192.png' } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#6d4aff' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="nl"><body>{children}</body></html>;
}
