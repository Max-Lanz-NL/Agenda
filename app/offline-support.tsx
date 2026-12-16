'use client';
import { useEffect, useState } from 'react';

export function OfflineSupport() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update(); window.addEventListener('online', update); window.addEventListener('offline', update);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(registration => {
        const warm = () => {
          if (!navigator.serviceWorker.controller) return;
          // Re-fetch already loaded public assets so the worker can retain them for offline reopening.
          for (const asset of Array.from(document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src],link[rel="stylesheet"]'))) {
            const url = asset instanceof HTMLScriptElement ? asset.src : asset.href;
            if (new URL(url, location.href).origin === location.origin && url.includes('/_next/static/')) void fetch(url).catch(() => {});
          }
        };
        if (registration.active && navigator.serviceWorker.controller) warm();
        else navigator.serviceWorker.addEventListener('controllerchange', warm, { once: true });
      }).catch(() => {});
    }
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return offline ? <div className="offline-banner" role="status">Offline · je opgeslagen agenda blijft beschikbaar. Wijzigingen worden verstuurd zodra je weer online bent.</div> : null;
}
