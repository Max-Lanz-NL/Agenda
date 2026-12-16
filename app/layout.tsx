import type { ReactNode } from 'react';
import './globals.css';
import { OfflineSupport } from './offline-support';
import { InputModality } from './input-modality';

export const metadata = { title: 'Morwin Agenda', description: 'Morwin Agenda — je afspraken, schoolrooster en taken op één plek.', applicationName: 'Morwin Agenda', appleWebApp: { capable: true, title: 'Morwin Agenda', statusBarStyle: 'default' } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#281b3d' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="nl"><body><InputModality /><OfflineSupport />{children}</body></html>;
}
