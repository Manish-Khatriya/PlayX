// Lightweight Stale-While-Revalidate browser cache for instant 0ms UI on reload/navigation
const PREFIX = 'playx_cache_v1:';
const memoryCache = new Map();

export function readCache(key, maxAgeMs = 24 * 60 * 60 * 1000) {
  const fullKey = PREFIX + key;
  const now = Date.now();

  const mem = memoryCache.get(fullKey);
  if (mem && now - mem.ts <= maxAgeMs) {
    return mem.data;
  }

  try {
    const raw = localStorage.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (now - parsed.ts > maxAgeMs) return null;
    memoryCache.set(fullKey, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeCache(key, data) {
  const fullKey = PREFIX + key;
  const entry = { ts: Date.now(), data };
  memoryCache.set(fullKey, entry);
  try {
    localStorage.setItem(fullKey, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
