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
  const tailwindPath = resolveJs("tailwindcss", importBasePath, ctx.tsconfigPath);

  // eslint-disable-next-line eslint-plugin-typescript/naming-convention
  const { __unstable__loadDesignSystem } = await import(normalize(tailwindPath));

  track(ctx.tailwindConfigPath);
  const css = await readFile(ctx.tailwindConfigPath, "utf-8");

  // Load the design system and set up a compatible context object that is
  // usable by the rest of the plugin
  const design = await __unstable__loadDesignSystem(css, {
    base: importBasePath,
    loadModule: async (id: string, base: string, resourceType: string) => ({
      base,
      module: await loadResource(ctx, track, id, base, resourceType)
    }),

    loadStylesheet: async (id: string, base: string) => {
      try {
        const resolved = resolveCss(id, base, ctx.tsconfigPath);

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

async function loadResource(ctx: AsyncContext, track: TrackFile, id: string, base: string, resourceType: string): Promise<unknown> {
  try {
    return await loadModule(resolveJs(id, base, ctx.tsconfigPath), track, ctx.tsconfigPath);
  } catch (error){
    console.error(`Unable to load ${resourceType}: ${id}`, error);

    if(resourceType === "config"){
      return {};
    }

    if(resourceType === "plugin"){
      return () => {};
    }
  }
}
