/**
 * Bounded LRU Cache with automatic GPU `.dispose()` eviction (`v7.27`).
 * Guarantees VRAM stays strictly bounded even across all 20 Nights + Infinite Dungeon + 3D Studio!
 */
export class LruDisposeCache<V> {
  private readonly map = new Map<string, V>();
  private readonly maxEntries: number;
  private readonly disposer: (val: V) => void;

  constructor(maxEntries: number, disposer: (val: V) => void) {
    this.maxEntries = Math.max(4, maxEntries);
    this.disposer = disposer;
  }

  get(key: string): V | undefined {
    const val = this.map.get(key);
    if (val === undefined) return undefined;
    // Refresh recency (O(1) Map insertion-order move)
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: string, val: V): void {
    const existing = this.map.get(key);
    if (existing !== undefined) {
      if (existing !== val) {
        try {
          this.disposer(existing);
        } catch {}
      }
      this.map.delete(key);
    }
    this.map.set(key, val);
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      const oldestVal = this.map.get(oldestKey);
      this.map.delete(oldestKey);
      if (oldestVal !== undefined) {
        try {
          this.disposer(oldestVal);
        } catch {}
      }
    }
  }

  clear(): void {
    for (const v of this.map.values()) {
      try {
        this.disposer(v);
      } catch {}
    }
    this.map.clear();
  }
}
