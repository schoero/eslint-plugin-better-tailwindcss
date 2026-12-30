import type { CanonicalClasses, CanonicalClassOptions } from "../tailwindcss/canonical-classes.js";
import type { ClassOrder } from "../tailwindcss/class-order.js";
import type { ConflictingClasses } from "../tailwindcss/conflicting-classes.js";
import type { CustomComponentClasses } from "../tailwindcss/custom-component-classes.js";
import type { DissectedClasses } from "../tailwindcss/dissect-classes.js";
import type { Prefix, Separator, Suffix } from "../tailwindcss/prefix.js";
import type { UnknownClass } from "../tailwindcss/unknown-classes.js";
import type { VariantOrder } from "../tailwindcss/variant-order.js";
import type { AsyncContext } from "../utils/context.js";


export interface Operations {
  getCanonicalClasses: (ctx: AsyncContext, classes: string[], options: CanonicalClassOptions) => CanonicalClasses;
  getClassOrder: (ctx: AsyncContext, classes: string[]) => ClassOrder;
  getConflictingClasses: (ctx: AsyncContext, classes: string[]) => ConflictingClasses;
  getCustomComponentClasses: (ctx: AsyncContext) => CustomComponentClasses;
  getDissectedClasses: (ctx: AsyncContext, classes: string[]) => DissectedClasses;
  getPrefix: (ctx: AsyncContext) => { prefix: Prefix; separator: Separator; suffix: Suffix; };
  getUnknownClasses: (ctx: AsyncContext, classes: string[]) => UnknownClass[];
  getVariantOrder: (ctx: AsyncContext, classes: string[]) => VariantOrder;
}

// what the worker of every Tailwind CSS version handles in addition to the operations of its version.
export interface WorkerOperations extends Operations {
  releaseTailwindContext: (contextKey: string) => boolean;
}

// the Tailwind CSS context an operation was computed from.
export interface TailwindContextInfo {
  // the files the context was built from, with the modification time they had when they were read.
  files: Record<string, number>;
  // changes when one of the files changes.
  version: string;
}

export interface OperationResponse<Result> {
  // undefined if the operation does not depend on the Tailwind CSS context.
  context: TailwindContextInfo | undefined;
  result: Result;
}

// mapped type variant that enables correlated generic dispatch https://github.com/microsoft/TypeScript/issues/30581
type Handlers<AllOperations extends Record<keyof AllOperations, (...args: any[]) => unknown>> = {
  [Operation in keyof AllOperations]: (...args: Parameters<AllOperations[Operation]>) => Promise<ReturnType<AllOperations[Operation]>>;
};

export type OperationHandlers = Handlers<Operations>;
export type WorkerOperationHandlers = Handlers<WorkerOperations>;

export type RunOperation = <Operation extends keyof Operations>(operation: Operation, ...args: Parameters<Operations[Operation]>) => OperationResponse<ReturnType<Operations[Operation]>>;

// what is sent to the worker. `refreshCount` is the refresh count of the ESLint thread's cache when the operation was sent.
export type SendOperation = <Operation extends keyof WorkerOperations>(refreshCount: number, operation: Operation, ...args: Parameters<WorkerOperations[Operation]>) => OperationResponse<ReturnType<WorkerOperations[Operation]>>;
