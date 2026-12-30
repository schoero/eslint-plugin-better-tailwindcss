import fs from "node:fs";

import enhancedResolve from "enhanced-resolve";

import { cache, cacheKey } from "./cache.js";


type Resolver = ReturnType<typeof enhancedResolve.ResolverFactory.createResolver>;

interface ResolverOptions {
  conditionNames: string[];
  extensions: string[];
  mainFields: string[];
}

// resolved paths are cached by the callers, so the resolvers use the file system directly
// instead of keeping a second cache of their own
function createCachedResolver(name: string, { conditionNames, extensions, mainFields }: ResolverOptions) {
  return (tsconfigPath: string | undefined): Resolver => cache.getOrCreate(
    cacheKey("resolver", name, tsconfigPath),
    () => enhancedResolve.ResolverFactory.createResolver({
      conditionNames,
      extensions,
      fileSystem: fs,
      mainFields,
      tsconfig: tsconfigPath ?? false,
      useSyncFileSystemCalls: true
    }),
    { files: tsconfigPath ? [tsconfigPath] : [] }
  );
}

const getESMResolver = createCachedResolver("esm", { conditionNames: ["node", "import"], extensions: [".mjs", ".js"], mainFields: ["module"] });
const getCJSResolver = createCachedResolver("cjs", { conditionNames: ["node", "require"], extensions: [".js", ".cjs"], mainFields: ["main"] });
const getCSSResolver = createCachedResolver("css", { conditionNames: ["style"], extensions: [".css"], mainFields: ["style"] });

const jsonResolver = enhancedResolve.ResolverFactory.createResolver({
  conditionNames: ["json"],
  extensions: [".json"],
  fileSystem: fs,
  useSyncFileSystemCalls: true
});


export function resolveJs(path: string, cwd: string, tsconfigPath?: string): string {
  try {
    return getESMResolver(tsconfigPath).resolveSync({}, cwd, path) || path;
  } catch {
    return getCJSResolver(tsconfigPath).resolveSync({}, cwd, path) || path;
  }
}

export function resolveCss(path: string, cwd: string, tsconfigPath?: string): string | undefined {
  try {
    return getCSSResolver(tsconfigPath).resolveSync({}, cwd, path) || undefined;
  } catch {}
}

export function resolveJson(path: string, cwd: string): string | undefined {
  try {
    return jsonResolver.resolveSync({}, cwd, path) || undefined;
  } catch {}
}
