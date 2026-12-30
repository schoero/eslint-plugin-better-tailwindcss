import { runAsWorker } from "synckit";

import {
  createOperationRunner,
  observeHeapPressure,
  releaseTailwindContext
} from "../async-utils/tailwind-context.js";
import { getClassOrder } from "./class-order.async.v3.js";
import { createTailwindContext } from "./context.async.v3.js";
import { getCustomComponentClasses } from "./custom-component-classes.async.v3.js";
import { getDissectedClasses } from "./dissect-classes.async.v3.js";
import { getPrefix, getSeparator, getSuffix } from "./prefix.async.v3.js";
import { getUnknownClasses } from "./unknown-classes.async.v3.js";
import { getVariantOrder } from "./variant-order.async.v3.js";

import type { OperationHandlers } from "../async-utils/operations.js";
import type { CanonicalClasses } from "./canonical-classes.js";
import type { ConflictingClasses } from "./conflicting-classes.js";


const handlers: OperationHandlers = {
  getCanonicalClasses: async (_ctx, _classes, _options) => {
    return {} satisfies CanonicalClasses;
  },
  getClassOrder: async (ctx, classes) => {
    const tailwindContext = await createTailwindContext(ctx);
    return getClassOrder(tailwindContext, classes);
  },
  getConflictingClasses: async (_ctx, _classes) => {
    return {} satisfies ConflictingClasses;
  },
  getCustomComponentClasses: async ctx => {
    return getCustomComponentClasses(ctx);
  },
  getDissectedClasses: async (ctx, classes) => {
    const tailwindContext = await createTailwindContext(ctx);
    return getDissectedClasses(ctx, tailwindContext, classes);
  },
  getPrefix: async ctx => {
    const tailwindContext = await createTailwindContext(ctx);
    return { prefix: getPrefix(tailwindContext), separator: getSeparator(tailwindContext), suffix: getSuffix(tailwindContext) };
  },
  getUnknownClasses: async (ctx, classes) => {
    const tailwindContext = await createTailwindContext(ctx);
    return getUnknownClasses(ctx, tailwindContext, classes);
  },
  getVariantOrder: async () => {
    return getVariantOrder();
  },
  releaseTailwindContext: async contextKey => {
    return releaseTailwindContext(contextKey);
  }
};

observeHeapPressure();
runAsWorker(createOperationRunner(handlers));
