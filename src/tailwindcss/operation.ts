import { resolve } from "node:path";

import { createSyncFn } from "synckit";

import { cache, cacheKey } from "better-tailwindcss:utils/cache.js";
import { getWorkerOptions } from "better-tailwindcss:utils/worker.js";

import type { Context } from "better-tailwindcss:types/rule.js";
import type { CacheKeyPart, CacheOptions } from "better-tailwindcss:utils/cache.js";
import type { AsyncContext } from "better-tailwindcss:utils/context.js";
import type {
  OperationResponse,
  RunOperation,
  SendOperation,
  TailwindContextInfo
} from "better-tailwindcss:utils/operations.js";


// a context that none of the last linted files used is released in the worker.
// the limit doubles every time a released context has to be built again
const MIN_IDLE_LINTED_FILES = 100;
const MAX_IDLE_LINTED_FILES = 3200;

interface ContextRecord {
  // the number of linted files without the context after which it is released
  idleLimit: number;
  lastUsedFile: number;
  // the major version of the worker that holds the context
  major: number;
  released: boolean;
}

// what the ESLint thread knows about the contexts the workers hold.
// not stored in `cache`: an evicted or cleared record would leave its context in the worker until the process ends
const contextRecords = new Map<string, ContextRecord>();

const startedFiles = new WeakSet<object>();

let lintedFiles = 0;

// every rule calls this for every linted file, only the first call has an effect.
// files are told apart by their ast because oxlint reuses one source code object for every file, but parses a new ast for every lint pass
export function startLintedFile(ast: object): void {
  if(startedFiles.has(ast)){
    return;
  }

  startedFiles.add(ast);
  lintedFiles++;

  cache.refresh();
  releaseIdleContexts();
}

// the results cached for a released context stay valid, they are needed again if it is built again from unchanged files
function releaseIdleContexts(): void {
  for(const [contextKey, record] of contextRecords){
    if(!record.released && lintedFiles - record.lastUsedFile > record.idleLimit){
      record.released = true;
      releaseContext(contextKey, record.major);
    }
  }
}

// `sourceKey` identifies the cwd and options the context was resolved from.
// when they resolve to a different context, the config, the tsconfig or the tailwind installation moved and the previous context is never used again.
// it is released instead of being kept until the process ends. If other directories still share it, it is built again on their next use.
export function markContextUsed(sourceKey: string, contextKey: string, major: number): void {
  const previous = cache.get<{ contextKey: string; major: number; }>(sourceKey);

  if(previous?.contextKey !== contextKey || previous.major !== major){
    cache.set(sourceKey, { contextKey, major });

    if(previous){
      cache.delete(previous.contextKey);
      contextRecords.delete(previous.contextKey);
      releaseContext(previous.contextKey, previous.major);
    }
  }

  const record = contextRecords.get(contextKey);

  if(record){
    record.lastUsedFile = lintedFiles;
    record.major = major;
  } else {
    contextRecords.set(contextKey, { idleLimit: MIN_IDLE_LINTED_FILES, lastUsedFile: lintedFiles, major, released: false });
  }
}

// the context lives in the worker of the tailwind version that built it.
// releasing it only frees memory, a worker that times out or a version that is no longer installed must not fail linting
function releaseContext(contextKey: string, major: number): void {
  try {
    createSendOperation(major)(cache.refreshCount, "releaseTailwindContext", contextKey);
  } catch {}
}

function createSendOperation(major: number): SendOperation {
  return createSyncFn(resolve(import.meta.dirname, `./tailwind.async.worker.v${major}.js`), getWorkerOptions()) as SendOperation;
}

export function createRunOperation(ctx: Context): RunOperation {
  const send = createSendOperation(ctx.version.major);

  return (operation, ...args) => send(cache.refreshCount, operation, ...args);
}

// `keyParts` is everything besides the context that the result depends on
export function getOrRunOperation<Result>(
  ctx: AsyncContext,
  name: string,
  keyParts: readonly CacheKeyPart[],
  run: () => OperationResponse<Result>
): Result {
  const key = cacheKey(name, ctx.contextKey, ...keyParts);
  const cached = cache.get<Result>(key);

  if(cached !== undefined){
    return cached;
  }

  const { context, result } = run();

  cache.set(key, result, storeContext(ctx, context));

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

    const entries: [key: string, value: Value][] = [];

    for(const [className, key] of uncachedKeys){
      values[className] = result[className];
      entries.push([key, result[className]]);
    }

    cache.setMany(entries, storeContext(ctx, context));
  }

  return values;
}

// records the Tailwind CSS context the worker used together with the files it was built from.
// results computed from it become stale as soon as one of these files changes, without a round trip to the worker.
// a context that the worker built again from changed files has a new version, which makes the results computed from the previous one stale.
// returns the options to cache these results with.
function storeContext({ contextKey }: AsyncContext, context: TailwindContextInfo | undefined): CacheOptions {
  if(!context){
    return {};
  }

  const record = contextRecords.get(contextKey);

  // a released context that the worker answers with again had to be built again
  if(record?.released){
    record.released = false;
    record.idleLimit = Math.min(record.idleLimit * 2, MAX_IDLE_LINTED_FILES);
  }

  if(cache.get<string>(contextKey) !== context.version){
    // the worker built the context again because a file changed, so the modification times
    // memoized at the start of the linted file are outdated
    cache.refresh();
    cache.set(contextKey, context.version, { files: context.files });
  }

  return { dependencies: [contextKey] };
}
