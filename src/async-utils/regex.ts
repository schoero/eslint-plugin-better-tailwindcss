import { cache, cacheKey } from "./cache.js";


// returns a cached `RegExp` for a pattern that is only known at runtime, for example from options.
// use regex literals for static patterns instead.
export function getCachedRegex(pattern: string): RegExp {
  return cache.getOrCreate(cacheKey("regex", pattern), () => new RegExp(pattern));
}
