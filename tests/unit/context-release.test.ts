import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { TestDirectory } from "better-tailwindcss:tests/utils/tmp.js";
import { cache } from "better-tailwindcss:utils/cache.js";
import { async } from "better-tailwindcss:utils/context.js";

import type { Context } from "better-tailwindcss:types/rule.js";


const { createSyncFn, send } = vi.hoisted(() => {
  const send = vi.fn((..._args: unknown[]) => {
    throw new Error("worker timed out");
  });

  return {
    createSyncFn: vi.fn((_workerPath: string, _options: unknown) => send),
    send
  };
});

// a worker that never answers
vi.mock("synckit", async importOriginal => ({ ...await importOriginal<typeof import("synckit")>(), createSyncFn }));

// a configured file that exists is resolved the same way by every tailwind version,
// the default config can only be resolved for the installed one
const directory = new TestDirectory({ "tailwind.css": "" });

function createContext(major: number) {
  return {
    cwd: directory.directory,
    installation: directory.directory,
    options: { entryPoint: "./tailwind.css" },
    version: { major, minor: 0, patch: 0 }
  } as unknown as Context;
}

beforeEach(() => {
  cache.clear();
  createSyncFn.mockClear();
  send.mockClear();
});

afterAll(() => {
  directory.cleanUp();
});

describe("context release", () => {

  it("should not fail when the worker can not release the previous context", () => {
    async(createContext(4));

    expect(() => async(createContext(3))).not.toThrow();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("should release the previous context in the worker of the tailwind version that built it", () => {
    async(createContext(4));
    async(createContext(3));

    expect(createSyncFn.mock.calls.map(([workerPath]) => workerPath)).toEqual([expect.stringMatching(/tailwind\.async\.worker\.v4\.js$/)]);
    expect(send).toHaveBeenCalledWith(expect.any(Number), "releaseTailwindContext", expect.any(String));
  });

  it("should not release anything while the context stays the same", () => {
    async(createContext(4));
    async(createContext(4));

    expect(send).not.toHaveBeenCalled();
  });

});
