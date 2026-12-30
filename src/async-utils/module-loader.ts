import { hash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import * as nodeModule from "node:module";
import { dirname, isAbsolute, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { cache } from "./cache.js";
import { RELOAD_PARAM, resolveSync } from "./reload-hook.js";
import { resolveJs } from "./resolvers.js";

import type { TrackFile } from "./tailwind-context.js";


const EXTENSIONS = ["", ".js", ".cjs", ".mjs", ".ts", ".cts", ".mts", "/index.js", "/index.cjs", "/index.mjs", "/index.ts"];
const COMMON_JS = /\bmodule\.exports\b/;
const IMPORTS = /(?:\bfrom|\bimport|\bimport\s*\(|\brequire\s*\()\s*["'`]([^"'`]+)["'`]/g;

const require = nodeModule.createRequire(import.meta.url);

let hookRegistered = false;

// loads a config or plugin with its current content. Node never loads a module twice, a changed file is only read again under a new url.
// the files it imports inherit the parameter from the hook, without it they would stay cached
export async function loadModule(path: string, track: TrackFile, tsconfigPath: string | undefined): Promise<unknown> {
  registerReloadHook();

  const files = getModuleDependencies(path, tsconfigPath);

  for(const file of files){
    track(file);
    // the require cache is keyed by the real path, a file in a symlinked directory would otherwise stay cached
    delete require.cache[realpathSync(file)];
  }

  try {
    // `import()` returns an empty module for a reloaded commonjs file that only re-exports another one
    if(COMMON_JS.test(readFileSync(path, "utf-8"))){
      return getDefaultExport(require(path));
    }

    const url = pathToFileURL(path);
    url.searchParams.set(RELOAD_PARAM, getFilesVersion(files));

    return getDefaultExport(await import(url.href));
  } catch {
    // typescript that node can't run itself
    const { createJiti } = await import("jiti");
    return createJiti(import.meta.url, { fsCache: false, moduleCache: false }).import(path, { default: true });
  }
}

function getDefaultExport(module: { default?: unknown; }): unknown {
  return module.default ?? module;
}

// node keeps every version of a module until the process ends, so unchanged files have to keep their url when a context is built again
function getFilesVersion(files: Set<string>): string {
  const snapshot = [...files].map(file => [file, cache.modified(file)]);
  return hash("sha256", JSON.stringify(snapshot), "base64url");
}

// the file itself and the files it imports. Installed packages that are imported by name are skipped, they only change when they are installed again.
// relative imports are followed inside of installed packages too, so that an updated plugin is loaded again as a whole
function getModuleDependencies(path: string, tsconfigPath: string | undefined, files = new Set<string>()): Set<string> {
  if(files.has(path)){
    return files;
  }

  files.add(path);

  for(const [, specifier] of readFileSync(path, "utf-8").matchAll(IMPORTS)){
    const file = specifier.startsWith(".")
      ? resolveRelativeImport(specifier, dirname(path))
      : resolveLocalPackage(specifier, dirname(path), tsconfigPath);

    if(file){
      getModuleDependencies(file, tsconfigPath, files);
    }
  }

  return files;
}

function resolveRelativeImport(specifier: string, directory: string): string | undefined {
  // typescript files import each other with the extension of the compiled file
  const typescript = specifier.replace(/\.([cm]?)js$/, ".$1ts");

  return [...EXTENSIONS.map(extension => specifier + extension), typescript]
    .map(candidate => resolve(directory, candidate))
    .find(isFile);
}

// packages of a monorepo are linked into `node_modules`, but resolve to their directory outside of it
function resolveLocalPackage(specifier: string, directory: string, tsconfigPath: string | undefined): string | undefined {
  try {
    const path = resolveJs(specifier, directory, tsconfigPath);
    return isAbsolute(path) && isFile(path) && !path.includes(`${sep}node_modules${sep}`) ? path : undefined;
  } catch {}
}

function isFile(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
}

function registerReloadHook(): void {
  if(hookRegistered){
    return;
  }

  hookRegistered = true;

  // node 26 deprecates `register()`, node before 22.15 doesn't have `registerHooks()`
  if("registerHooks" in nodeModule){
    nodeModule.registerHooks({ resolve: resolveSync });
  } else {
    (nodeModule as typeof import("node:module")).register("./reload-hook.js", import.meta.url);
  }
}
