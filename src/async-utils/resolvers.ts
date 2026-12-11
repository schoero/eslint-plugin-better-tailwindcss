import fs from "node:fs";
import { dirname, isAbsolute, relative, sep } from "node:path";

import enhancedResolve from "enhanced-resolve";

import { withCache } from "../async-utils/cache.js";

import type { AsyncContext } from "../utils/context.js";


const fileSystem = new enhancedResolve.CachedInputFileSystem(fs, 30_000);

const getESMResolver = (ctx: AsyncContext | undefined) => withCache("esm-resolver", ctx?.tsconfigPath, () => enhancedResolve.ResolverFactory.createResolver({
  conditionNames: ["node", "import"],
  extensions: [".mjs", ".js"],
  fileSystem,
  mainFields: ["module"],
  tsconfig: ctx?.tsconfigPath ?? false,
  useSyncFileSystemCalls: true
}));

const getCJSResolver = (ctx: AsyncContext | undefined) => withCache("cjs-resolver", ctx?.tsconfigPath, () => enhancedResolve.ResolverFactory.createResolver({
  conditionNames: ["node", "require"],
  extensions: [".js", ".cjs"],
  fileSystem,
  mainFields: ["main"],
  tsconfig: ctx?.tsconfigPath ?? false,
  useSyncFileSystemCalls: true
}));

const getCSSResolver = (ctx: AsyncContext | undefined, tsconfigOnly = false) => withCache(tsconfigOnly ? "css-tsconfig-resolver" : "css-resolver", ctx?.tsconfigPath, () => enhancedResolve.ResolverFactory.createResolver({
  conditionNames: ["style"],
  ...tsconfigOnly && { exportsFields: [], importsFields: [], modules: [] },
  extensions: [".css"],
  fileSystem,
  mainFields: ["style"],
  tsconfig: ctx?.tsconfigPath ?? false,
  useSyncFileSystemCalls: true
}));

const jsonResolver = enhancedResolve.ResolverFactory.createResolver({
  conditionNames: ["json"],
  extensions: [".json"],
  fileSystem,
  useSyncFileSystemCalls: true
});


export function resolveJs(path: string, cwd: string): string;
export function resolveJs(ctx: AsyncContext, path: string, cwd?: string): string;
export function resolveJs(ctxOrPath: AsyncContext | string | undefined, pathOrCwd: string, cwdOrUndefined?: string): string {
  const ctx = typeof ctxOrPath === "object" ? ctxOrPath : undefined;
  const path = typeof ctxOrPath === "string" ? ctxOrPath : pathOrCwd;
  const cwd = (typeof ctxOrPath === "object" ? cwdOrUndefined : pathOrCwd)!;

  try {
    return getESMResolver(ctx).resolveSync({}, cwd, path) || path;
  } catch {
    return getCJSResolver(ctx).resolveSync({}, cwd, path) || path;
  }
}

export function resolveCss(path: string, cwd: string): string;
export function resolveCss(ctx: AsyncContext, path: string, cwd?: string): string;
export function resolveCss(ctxOrPath: AsyncContext | string | undefined, pathOrCwd: string, cwdOrUndefined?: string): string {
  const ctx = typeof ctxOrPath === "object" ? ctxOrPath : undefined;
  const path = typeof ctxOrPath === "string" ? ctxOrPath : pathOrCwd;
  const cwd = (typeof ctxOrPath === "object" ? cwdOrUndefined : pathOrCwd)!;

  if(ctx?.tsconfigPath && cwd && !isAbsolute(path) && !path.startsWith(".")){
    const configDirectory = dirname(ctx.tsconfigPath);
    const importer = relative(configDirectory, cwd);

    if(importer === ".." || importer.startsWith(`..${sep}`) || isAbsolute(importer)){
      // enhanced-resolve only applies tsconfig paths to requests inside its directory.
      // Look up mappings there before resolving package imports from the stylesheet.
      try {
        const resolved = getCSSResolver(ctx, true).resolveSync({}, configDirectory, path);

        if(resolved){
          return resolved;
        }
      } catch {}
    }
  }

  try {
    return getCSSResolver(ctx).resolveSync({}, cwd, path) || path;
  } catch {
    return path;
  }
}

export function resolveJson(path: string, cwd: string): string | undefined {
  try {
    return jsonResolver.resolveSync({}, cwd, path) || undefined;
  } catch {}
}
