import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { TestDirectory } from "better-tailwindcss:tests/utils/tmp.js";
import { cache } from "better-tailwindcss:utils/cache.js";
import {
  createOperationRunner,
  getHeapThreshold,
  loadTailwindContext,
  releaseContextsOnHeapPressure
} from "better-tailwindcss:utils/tailwind-context.js";

import type { AsyncContext } from "better-tailwindcss:utils/context.js";
import type { OperationHandlers } from "better-tailwindcss:utils/operations.js";


const MB = 1024 * 1024;
const threshold = 512 * MB;

const directories: TestDirectory[] = [];

function createContext(contextKey: string) {
  return { contextKey } as AsyncContext;
}

function createBuilder() {
  const builder = {
    build: async () => ({ build: ++builder.builds }),
    builds: 0
  };

  return builder;
}

beforeEach(() => {
  cache.clear();
});

afterEach(() => {
  for(const directory of directories.splice(0)){
    directory.cleanUp();
  }
});

describe("heap threshold", () => {

  it("should use 512 MB when the heap limit is large", () => {
    expect(getHeapThreshold(4096 * MB)).toBe(512 * MB);
  });

  it("should use half of the heap limit when it is small", () => {
    expect(getHeapThreshold(768 * MB)).toBe(384 * MB);
  });

});

describe("context release on heap pressure", () => {

  it("should keep the contexts while the heap stays below the threshold", async () => {
    const builder = createBuilder();

    await loadTailwindContext(createContext("tailwind-context:below"), builder.build);

    expect(releaseContextsOnHeapPressure(threshold, threshold)).toBe(false);

    await loadTailwindContext(createContext("tailwind-context:below"), builder.build);

    expect(builder.builds).toBe(1);
  });

  it("should release every context once the heap exceeds the threshold", async () => {
    const builder = createBuilder();

    await loadTailwindContext(createContext("tailwind-context:first"), builder.build);
    await loadTailwindContext(createContext("tailwind-context:second"), builder.build);

    expect(releaseContextsOnHeapPressure(threshold + 1, threshold)).toBe(true);

    await loadTailwindContext(createContext("tailwind-context:first"), builder.build);
    await loadTailwindContext(createContext("tailwind-context:second"), builder.build);

    expect(builder.builds).toBe(4);
  });

  it("should report the same version for a context that was built again from unchanged files", async () => {
    const directory = new TestDirectory({ "tailwind.css": "@import \"tailwindcss\";" });
    directories.push(directory);

    const ctx = createContext("tailwind-context:version");
    let builds = 0;

    const handlers = {
      getPrefix: async () => loadTailwindContext(ctx, async (_ctx, track) => {
        track(directory.files["tailwind.css"].path);
        return { build: ++builds };
      })
    } as unknown as OperationHandlers;

    const run = createOperationRunner(handlers);
    const before = await run(0, "getPrefix", ctx);

    releaseContextsOnHeapPressure(threshold + 1, threshold);

    const after = await run(0, "getPrefix", ctx);

    expect(builds).toBe(2);
    expect(after.context?.version).toBeDefined();
    expect(after.context?.version).toBe(before.context?.version);
  });

});
