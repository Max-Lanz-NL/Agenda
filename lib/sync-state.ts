export type SyncCache<T> = { value: T; baseline: T | null; pending: boolean };

export function syncFingerprint(value: unknown): string {
  return JSON.stringify(value, (_key, item) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
    }
    return item;
  });
}

export function chooseWorkspace<T>(cached: SyncCache<T> | null, remote: T | null, fallback: T) {
  if (cached?.pending) {
    const conflict = syncFingerprint(cached.baseline) !== syncFingerprint(remote);
    return { value: cached.value, conflict };
  }
  return { value: remote || cached?.value || fallback, conflict: false };
}
