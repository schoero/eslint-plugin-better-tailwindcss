import { runTailwindWorker } from "../async-utils/tailwind-context.js";
import { getClassOrder } from "./class-order.async.v3.js";
import { createTailwindContext } from "./context.async.v3.js";
import { getCustomComponentClasses } from "./custom-component-classes.async.v3.js";
import { getDissectedClasses } from "./dissect-classes.async.v3.js";
import { getPrefix, getSeparator, getSuffix } from "./prefix.async.v3.js";
import { getUnknownClasses } from "./unknown-classes.async.v3.js";
import { getVariantOrder } from "./variant-order.async.v3.js";

import type { CanonicalClasses } from "./canonical-classes.js";
import type { ConflictingClasses } from "./conflicting-classes.js";


runTailwindWorker({
  getCanonicalClasses: async (_ctx, _classes, _options) => {
    return {} satisfies CanonicalClasses;
  },
  getClassOrder: async (ctx, classes) => getClassOrder(await createTailwindContext(ctx), classes),
  getConflictingClasses: async (_ctx, _classes) => {
    return {} satisfies ConflictingClasses;
  },
  getCustomComponentClasses: async ctx => {
    return getCustomComponentClasses(ctx);
  },
  getDissectedClasses: async (ctx, classes) => getDissectedClasses(await createTailwindContext(ctx), classes),
  getPrefix: async ctx => {
    const tailwindContext = await createTailwindContext(ctx);
    return { prefix: getPrefix(tailwindContext), separator: getSeparator(tailwindContext), suffix: getSuffix(tailwindContext) };
  },
  getUnknownClasses: async (ctx, classes) => getUnknownClasses(ctx, await createTailwindContext(ctx), classes),
  getVariantOrder: async () => {
    return getVariantOrder();
  }
});
