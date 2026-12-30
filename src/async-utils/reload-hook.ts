import type { ResolveFnOutput, ResolveHook, ResolveHookContext, ResolveHookSync } from "node:module";


export const RELOAD_PARAM = "better-tailwindcss-reload";

export const resolveSync: ResolveHookSync = (specifier, context, nextResolve) => inheritReloadParam(context, nextResolve(specifier, context));

// node before 22.15 only has asynchronous hooks, it loads this file by itself and looks for this export
export const resolve: ResolveHook = async (specifier, context, nextResolve) => inheritReloadParam(context, await nextResolve(specifier, context));

function inheritReloadParam({ parentURL }: ResolveHookContext, result: ResolveFnOutput): ResolveFnOutput {
  if(!parentURL?.startsWith("file:") || !result.url.startsWith("file:")){
    return result;
  }

  const reload = new URL(parentURL).searchParams.get(RELOAD_PARAM);

  if(reload === null){
    return result;
  }

  const url = new URL(result.url);
  url.searchParams.set(RELOAD_PARAM, reload);

  return { ...result, url: url.href };
}
