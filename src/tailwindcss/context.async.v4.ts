import { readFile } from "node:fs/promises";
import { dirname } from "node:path";

import { loadModule } from "../async-utils/module-loader.js";
import { normalize } from "../async-utils/path.js";
import { resolveCss, resolveJs } from "../async-utils/resolvers.js";
import { loadTailwindContext } from "../async-utils/tailwind-context.js";

import type { TrackFile } from "../async-utils/tailwind-context.js";
import type { AsyncContext } from "../utils/context.js";


export const createTailwindContext = async (ctx: AsyncContext) => loadTailwindContext(ctx, buildTailwindContext);

async function buildTailwindContext(ctx: AsyncContext, track: TrackFile) {
  const importBasePath = dirname(ctx.tailwindConfigPath);
  const tailwindPath = resolveJs(ctx, "tailwindcss", importBasePath);

  // eslint-disable-next-line eslint-plugin-typescript/naming-convention
  const { __unstable__loadDesignSystem } = await import(normalize(tailwindPath));

  track(ctx.tailwindConfigPath);
  const css = await readFile(ctx.tailwindConfigPath, "utf-8");

  // Load the design system and set up a compatible context object that is
  // usable by the rest of the plugin
  const design = await __unstable__loadDesignSystem(css, {
    base: importBasePath,
    loadModule: createLoader(ctx, track, {
      filepath: ctx.tailwindConfigPath,
      legacy: false,
      onError: (id, err, resourceType) => {
        console.error(`Unable to load ${resourceType}: ${id}`, err);

        if(resourceType === "config"){
          return {};
        } else if(resourceType === "plugin"){
          return () => {};
        }
      }
    }),

    loadStylesheet: async (id: string, base: string) => {
      try {
        const resolved = resolveCss(ctx, id, base);

        if(!resolved){
          return {
            base: "",
            content: ""
          };
        }

        track(resolved);

        return {
          base: dirname(resolved),
          content: await readFile(resolved, "utf-8")
        };
      } catch {
        return {
          base: "",
          content: ""
        };
      }
    }
  });

  return design;
}

function createLoader<T>(ctx: AsyncContext, track: TrackFile, {
  filepath,
  legacy,
  onError
}: {
  filepath: string;
  legacy: boolean;
  onError: (id: string, error: unknown, resourceType: string) => T;
}) {
  async function loadFile(id: string, base: string, resourceType: string) {
    try {
      return await loadModule(ctx, resolveJs(ctx, id, base), track) as T;
    } catch (err){
      return onError(id, err, resourceType);
    }
  }

  if(legacy){
    const baseDir = dirname(filepath);
    return async (id: string) => loadFile(id, baseDir, "module");
  }

  return async (id: string, base: string, resourceType: string) => {
    return {
      base,
      module: await loadFile(id, base, resourceType)
    };
  };
}
