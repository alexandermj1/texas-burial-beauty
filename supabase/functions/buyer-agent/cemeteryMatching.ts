export * from "../_shared/cemeteryMatching.ts";
import { cemeteryNameKey, resolveBuyerCemetery as resolve, type CemeteryEntry } from "../_shared/cemeteryMatching.ts";

// Index once per directory read; exact stock names must not scan the entire registry per listing.
const indexes = new WeakMap<CemeteryEntry[], Map<string, CemeteryEntry[]>>();
const results = new WeakMap<CemeteryEntry[], Map<string, CemeteryEntry | null>>();
export function resolveBuyerCemetery<T extends CemeteryEntry>(raw: unknown, directory: T[], location?: unknown): T | null {
  let index = indexes.get(directory);
  if (!index) {
    index = new Map();
    for (const entry of directory) {
      const key = cemeteryNameKey(entry.name);
      const group = index.get(key) ?? [];
      group.push(entry); index.set(key, group);
    }
    indexes.set(directory, index);
  }
  let cache = results.get(directory);
  if (!cache) { cache = new Map(); results.set(directory, cache); }
  const key = JSON.stringify([cemeteryNameKey(raw), cemeteryNameKey(location)]);
  if (cache.has(key)) return (cache.get(key) as T | null) ?? null;
  const candidates = index.get(cemeteryNameKey(raw)) as T[] | undefined;
  const found = resolve(raw, candidates ?? directory, location);
  cache.set(key, found);
  return found;
}
