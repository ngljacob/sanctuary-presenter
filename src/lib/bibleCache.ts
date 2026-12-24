import { BibleBook, normalizeBibleJson } from './bibleEngine';
import { sanctuaryBridge } from './bridge';

export type OfflineBibleVersionId = 'kjv' | 'hiligaynon' | 'esv' | 'niv';

const offlineBibleCache: Partial<
  Record<OfflineBibleVersionId, Promise<BibleBook[] | null>>
> = {};

/**
 * Loads and caches the bundled offline 66-book KJV, Hiligaynon, ESV, or NIV Bible in memory
 * so instant verse lookup & slide creation works with zero delay from anywhere in the app.
 */
export function getOfflineBibleBooks(
  version: OfflineBibleVersionId
): Promise<BibleBook[] | null> {
  if (!offlineBibleCache[version]) {
    offlineBibleCache[version] = sanctuaryBridge
      .loadBundledBible(version)
      .then((raw) => {
        const normalized = normalizeBibleJson(raw);
        if (!normalized) {
          delete offlineBibleCache[version];
        }
        return normalized;
      })
      .catch(() => {
        delete offlineBibleCache[version];
        return null;
      });
  }
  return offlineBibleCache[version]!;
}
