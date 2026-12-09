/**
 * @fileoverview Lightweight, memory-bounded in-memory TTL cache for static
 * scheme searches and deterministic eligibility checks.
 */

import { CACHE_CONFIG, HTTP_STATUS } from '../config/constants.js';

/**
 * Creates a bounded in-memory TTL cache.
 *
 * @param {object} [options={}] - Cache options.
 * @param {number} [options.ttlMs=600000] - Time-to-live in milliseconds (default 10 minutes).
 * @param {number} [options.maxEntries=250] - Maximum number of cached entries.
 * @returns {{
 *   get: (key: string) => unknown | undefined,
 *   set: (key: string, value: unknown) => void,
 *   invalidate: (key?: string) => void,
 *   size: () => number
 * }}
 */
export function createCache({
  ttlMs = CACHE_CONFIG.DEFAULT_TTL_MS,
  maxEntries = CACHE_CONFIG.DEFAULT_MAX_ENTRIES,
} = {}) {
  const store = new Map();

  /**
   * Retrieves a non-expired cached value by key.
   * @param {string} key - Cache key.
   * @returns {unknown | undefined}
   */
  function get(key) {
    const entry = store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return undefined;
    }

    return entry.value;
  }

  /**
   * Stores a value in the cache with TTL and oldest-entry eviction.
   * @param {string} key - Cache key.
   * @param {unknown} value - Value to cache.
   */
  function set(key, value) {
    if (store.has(key)) {
      store.delete(key);
    } else if (store.size >= maxEntries) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) {
        store.delete(oldestKey);
      }
    }

    store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Invalidates a specific key or clears the entire cache when key is omitted.
   * @param {string} [key] - Optional cache key.
   */
  function invalidate(key) {
    if (typeof key === 'string') {
      store.delete(key);
      return;
    }
    store.clear();
  }

  /**
   * Returns current number of entries in the cache.
   * @returns {number}
   */
  function size() {
    return store.size;
  }

  return { get, set, invalidate, size };
}

/**
 * Wraps an Express route handler with automatic response caching.
 *
 * @param {ReturnType<typeof createCache>} cache - Cache instance.
 * @param {(req: import('express').Request) => string} keyBuilder - Deterministic cache key builder.
 * @returns {import('express').RequestHandler}
 */
export function cacheMiddleware(cache, keyBuilder) {
  return function responseCache(req, res, next) {
    const key = keyBuilder(req);
    const cachedPayload = cache.get(key);

    if (cachedPayload !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.json(cachedPayload);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= HTTP_STATUS.OK && res.statusCode < 300) {
        cache.set(key, body);
      }
      res.set('X-Cache', 'MISS');
      return originalJson(body);
    };

    return next();
  };
}
