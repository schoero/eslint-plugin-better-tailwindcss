import { runTailwindWorker } from "../async-utils/tailwind-context.js";
import { getCanonicalClasses } from "./canonical-classes.async.v4.js";
import { getClassOrder } from "./class-order.async.v4.js";
import { getConflictingClasses } from "./conflicting-classes.async.v4.js";
import { createTailwindContext } from "./context.async.v4.js";
import { getCustomComponentClasses } from "./custom-component-classes.async.v4.js";
import { getDissectedClasses } from "./dissect-classes.async.v4.js";
import { getPrefix, getSeparator, getSuffix } from "./prefix.async.v4.js";
import { getUnknownClasses } from "./unknown-classes.async.v4.js";
import { getVariantOrder } from "./variant-order.async.v4.js";


runTailwindWorker({
  getCanonicalClasses: async (ctx, classes, options) => getCanonicalClasses(await createTailwindContext(ctx), classes, options),
  getClassOrder: async (ctx, classes) => getClassOrder(await createTailwindContext(ctx), classes),
  getConflictingClasses: async (ctx, classes) => getConflictingClasses(await createTailwindContext(ctx), classes),
  getCustomComponentClasses: async ctx => {
    // the result is derived from the same css files as the context, which tracks them
    await createTailwindContext(ctx);
    return getCustomComponentClasses(ctx);
  },
  getDissectedClasses: async (ctx, classes) => getDissectedClasses(await createTailwindContext(ctx), classes),
  getPrefix: async ctx => {
    const tailwindContext = await createTailwindContext(ctx);
    return { prefix: getPrefix(tailwindContext), separator: getSeparator(tailwindContext), suffix: getSuffix(tailwindContext) };
  },
  getUnknownClasses: async (ctx, classes) => getUnknownClasses(await createTailwindContext(ctx), classes),
  getVariantOrder: async (ctx, classes) => getVariantOrder(await createTailwindContext(ctx), classes)
});
