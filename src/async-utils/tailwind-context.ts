import { resolve } from "node:path";
import { constants, PerformanceObserver } from "node:perf_hooks";
import { getHeapStatistics } from "node:v8";

import { runAsWorker } from "synckit";

import { cache } from "./cache.js";
import { hashModifiedTimes } from "./fs.js";

import type { AsyncContext } from "../utils/context.js";
import type {
  OperationHandlers,
  OperationResponse,
  TailwindContextInfo,
  WorkerOperationHandlers,
  WorkerOperations
} from "./operations.js";


// records a file the context is built from. Call it before the file is read.
export type TrackFile = (path: string) => void;

interface CachedTailwindContext<TailwindContext> {
  context: TailwindContext;
  info: TailwindContextInfo;
}

// node reports the kind of a garbage collection in `detail`, which its types don't declare
interface GarbageCollectionEntry {
  detail?: { kind?: number; };
}

// the worker handles one operation at a time, this is the context the current operation used
let usedContext: TailwindContextInfo | undefined;

const MAX_HEAP_THRESHOLD = 512 * 1024 * 1024;

// returns the Tailwind CSS context for the config of `ctx`, every config has its own context.
// the context is built again when one of the files it was built from changes.
export async function loadTailwindContext<TailwindContext>(
  ctx: AsyncContext,
  build: (ctx: AsyncContext, track: TrackFile) => Promise<TailwindContext>
): Promise<TailwindContext> {
  let cached = cache.get<CachedTailwindContext<TailwindContext>>(ctx.contextKey);

  if(!cached){
    const files: Record<string, number> = {};

    const track: TrackFile = path => {
      const resolved = resolve(path);
      files[resolved] ??= cache.modified(resolved);
    };

    if(ctx.tsconfigPath){
      track(ctx.tsconfigPath);
    }

    const context = await build(ctx, track);

    cached = { context, info: { files, version: getContextVersion(files) } };

    // most rules use the context, counting it against the capacity would only evict it and force a rebuild.
    // the ESLint thread releases it instead, see `releaseTailwindContext()`
    cache.set(ctx.contextKey, cached, { files, weight: 0 });
  }

  usedContext = cached.info;

  return cached.context;
}

// a context that is released and built again from unchanged files keeps its version, so the results the ESLint thread cached for it stay valid
function getContextVersion(files: Record<string, number>): string {
  return hashModifiedTimes(Object.entries(files).sort(([a], [b]) => a < b ? -1 : 1));
}

// drops a context that the ESLint thread no longer needs, because its config resolves to a different context or because the last linted files didn't use it.
export function releaseTailwindContext(contextKey: string): boolean {
  return cache.delete(contextKey);
}

// tailwind's own caches grow with every new class, also in a context that is in use, until the worker runs out of memory and linting fails with a timeout.
// a fixed threshold keeps the heap small enough that garbage collection stays fast, half of the limit leaves room when the limit is lower
export function getHeapThreshold(heapSizeLimit: number): number {
  return Math.min(MAX_HEAP_THRESHOLD, heapSizeLimit / 2);
}

// the contexts are built again on their next use. Built from unchanged files they keep their version, so the results the ESLint thread cached stay valid
export function releaseContextsOnHeapPressure(usedHeapSize: number, threshold: number): boolean {
  if(usedHeapSize <= threshold){
    return false;
  }

  // besides the contexts, the worker only caches resolvers, which are cheap to create again
  cache.clear();

  return true;
}

// the heap is only checked after a major garbage collection, when it holds little more than what is still in use
function observeHeapPressure(): void {
  const threshold = getHeapThreshold(getHeapStatistics().heap_size_limit);

  new PerformanceObserver(list => {
    if(list.getEntries().some(entry => (entry as GarbageCollectionEntry).detail?.kind === constants.NODE_PERFORMANCE_GC_MAJOR)){
      releaseContextsOnHeapPressure(getHeapStatistics().used_heap_size, threshold);
    }
  }).observe({ entryTypes: ["gc"] });
}

// runs an operation in the worker and reports the context it used, so that the ESLint thread can cache the result.
export function createOperationRunner(operationHandlers: OperationHandlers) {
  const handlers: WorkerOperationHandlers = {
    ...operationHandlers,
    releaseTailwindContext: async contextKey => releaseTailwindContext(contextKey)
  };

  let lastRefreshCount: number | undefined;

  return async <Operation extends keyof WorkerOperations>(refreshCount: number, operation: Operation, ...args: Parameters<WorkerOperations[Operation]>): Promise<OperationResponse<ReturnType<WorkerOperations[Operation]>>> => {
    // the ESLint thread checks the files once per linted file, checking them on every operation would stat every tracked file again
    if(refreshCount !== lastRefreshCount){
      lastRefreshCount = refreshCount;
      cache.refresh();
    }

    usedContext = undefined;

    const result = await handlers[operation](...args);

    return { context: usedContext, result };
  };
}

export function runTailwindWorker(handlers: OperationHandlers): void {
  observeHeapPressure();
  runAsWorker(createOperationRunner(handlers));
}
