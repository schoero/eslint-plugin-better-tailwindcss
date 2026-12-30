import { resolve } from "node:path";

import { createSyncFn } from "synckit";

import { cache, cacheKey } from "better-tailwindcss:utils/cache.js";
import { getWorkerOptions } from "better-tailwindcss:utils/worker.js";

import type { Version } from "better-tailwindcss:types/rule.js";
import type { AsyncContext } from "better-tailwindcss:utils/context.js";
import type {
  OperationResponse,
  RunOperation,
  SendOperation,
  TailwindContextInfo
} from "better-tailwindcss:utils/operations.js";


// a context that none of the last linted files used is released in the worker.
// the limit doubles every time a released context has to be built again, at most `MAX_IDLE_DOUBLINGS` times
const IDLE_LINTED_FILES = 100;
const MAX_IDLE_DOUBLINGS = 5;

interface ContextRecord {
  lastUsedFile: number;
  // the major version of the worker that holds the context
  major: number;
  // how often the context had to be built again after it was released
  rebuilds: number;
  released: boolean;
}

// what the ESLint thread knows about the contexts the workers hold.
// not stored in `cache`: an evicted or cleared record would leave its context in the worker until the process ends
const contextRecords = new Map<string, ContextRecord>();

let lintedFiles = 0;

// call once per linted file, idle is measured in linted files
export function releaseIdleContexts(): void {
  lintedFiles++;

  for(const [contextKey, record] of contextRecords){
    const limit = IDLE_LINTED_FILES * 2 ** Math.min(record.rebuilds, MAX_IDLE_DOUBLINGS);

    if(record.released || lintedFiles - record.lastUsedFile <= limit){
      continue;
    }

    // the results cached for the context stay valid, they are needed again if it is built again from unchanged files
    record.released = true;
    releaseContext(contextKey, record.major);
  }
}

export function markContextUsed(contextKey: string, major: number): void {
  const record = contextRecords.get(contextKey);

  if(record){
    record.lastUsedFile = lintedFiles;
    record.major = major;
  } else {
    contextRecords.set(contextKey, { lastUsedFile: lintedFiles, major, rebuilds: 0, released: false });
  }
}

// a released context that the worker answers with again had to be built again
function markContextInWorker(contextKey: string): void {
  const record = contextRecords.get(contextKey);

  if(record?.released){
    record.released = false;
    record.rebuilds++;
  }
}

// releases a context that is never used again, because its config resolves to a different context now
export function dropContext(contextKey: string, major: number): void {
  contextRecords.delete(contextKey);
  releaseContext(contextKey, major);
}

// the context lives in the worker of the tailwind version that built it.
// releasing it only frees memory, a worker that times out or a version that is no longer installed must not fail linting
function releaseContext(contextKey: string, major: number): void {
  try {
    createRunOperation({ version: { major } })("releaseTailwindContext", contextKey);
  } catch {}
}

export function createRunOperation(ctx: { version: Pick<Version, "major">; }): RunOperation {
  const workerPath = resolve(import.meta.dirname, `./tailwind.async.worker.v${ctx.version.major}.js`);
  const send = createSyncFn(workerPath, getWorkerOptions()) as SendOperation;

  return (operation, ...args) => send(cache.refreshCount, operation, ...args);
}

export function getOrRunOperation<Result>(ctx: AsyncContext, key: string, run: () => OperationResponse<Result>): Result {
  const cached = cache.get<Result>(key);

  if(cached !== undefined){
    return cached;
  }

  const { context, result } = run();

  storeContext(ctx, context);
  storeResult(ctx, key, result, context);

  return result;
}

// for operations whose result for a class does not depend on the other classes
// every class is cached on its own, so classes that appear in many class lists are stored once and only new classes reach the worker
export function getOrRunOperationPerClass<Value>(
  ctx: AsyncContext,
  name: string,
  classes: string[],
  run: (uncachedClasses: string[]) => OperationResponse<Record<string, Value>>
): Record<string, Value> {
  const values: Record<string, Value> = Object.create(null);
  const uncachedKeys = new Map<string, string>();

  for(const className of classes){
    if(className in values || uncachedKeys.has(className)){
      continue;
    }

    const key = cacheKey(name, ctx.contextKey, className);
    const value = cache.get<Value>(key);

    if(value === undefined){
      uncachedKeys.set(className, key);
    } else {
      values[className] = value;
    }
  }

  if(uncachedKeys.size > 0){
    const { context, result } = run([...uncachedKeys.keys()]);

    storeContext(ctx, context);

    const entries: [key: string, value: Value][] = [];

    for(const [className, key] of uncachedKeys){
      values[className] = result[className];
      entries.push([key, result[className]]);
    }

    cache.setMany(entries, { dependencies: context ? [ctx.contextKey] : [] });
  }

  return values;
}

// records the Tailwind CSS context the worker used together with the files it was built from.
// results computed from it become stale as soon as one of these files changes, without a round trip to the worker.
// a context that the worker built again from changed files has a new version, which makes the results computed from the previous one stale.
export function storeContext(ctx: AsyncContext, context: TailwindContextInfo | undefined): void {
  if(context){
    markContextInWorker(ctx.contextKey);
  }

  if(!context || cache.get<string>(ctx.contextKey) === context.version){
    return;
  }

  // the worker built the context again because a file changed, so the modification times
  // memoized at the start of the linted file are outdated
  cache.refresh();
  cache.set(ctx.contextKey, context.version, { files: context.files });
}

export function storeResult(ctx: AsyncContext, key: string, result: unknown, context: TailwindContextInfo | undefined): void {
  cache.set(key, result, { dependencies: context ? [ctx.contextKey] : [] });
}
