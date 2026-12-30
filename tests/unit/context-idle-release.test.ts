import { statSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { Linter } from "eslint";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import eslintPluginBetterTailwindCSS from "better-tailwindcss:configs/config.js";
import { TEST_SYNTAXES } from "better-tailwindcss:tests/utils/lint.js";
import { TestDirectory } from "better-tailwindcss:tests/utils/tmp.js";
import { getTailwindCSSVersion } from "better-tailwindcss:tests/utils/version.js";
import { cache } from "better-tailwindcss:utils/cache.js";

import type { AsyncContext } from "better-tailwindcss:utils/context.js";


interface SentOperation {
  args: unknown[];
  name: string;
  workerPath: string;
}

const { failingReleases, sentOperations } = vi.hoisted(() => ({
  failingReleases: new Set<string>(),
  sentOperations: [] as SentOperation[]
}));

// every operation still reaches the real worker, the wrapper only records what is sent
vi.mock("synckit", async importOriginal => {
  const synckit = await importOriginal<typeof import("synckit")>();

  return {
    ...synckit,
    createSyncFn: (workerPath: string, options: Parameters<typeof synckit.createSyncFn>[1]) => {
      const send = synckit.createSyncFn<(...args: unknown[]) => unknown>(workerPath, options);
      const record = (refreshCount: number, name: string, ...args: unknown[]) => {
        sentOperations.push({ args, name, workerPath });

        if(name === "releaseTailwindContext" && failingReleases.has(args[0] as string)){
          throw new Error("worker timed out");
        }

        return send(refreshCount, name, ...args);
      };

      return record;
    }
  };
});

const { major } = getTailwindCSSVersion();

const directories: TestDirectory[] = [];

function createDirectory(files: Record<string, string>) {
  const directory = new TestDirectory(files);
  directories.push(directory);
  return directory;
}

function getConfigPath(name: string) {
  return major >= 4 ? `${name}.css` : `${name}.config.js`;
}

// a config for the installed tailwind version, optionally with a `brand` color
function getConfigContent(withBrandColor: boolean = false) {
  return major >= 4
    ? `@import "tailwindcss";${withBrandColor ? "\n@theme { --color-brand: #123456; }" : ""}`
    : `module.exports = { theme: { extend: { colors: { ${withBrandColor ? `brand: "#123456"` : ""} } } } };`;
}

function getConfig(name: string = "tailwind") {
  return { [getConfigPath(name)]: getConfigContent() };
}

function createLinter(directory: TestDirectory, configName: string = "tailwind") {
  const linter = new Linter({ configType: "flat", cwd: directory.directory });
  const configPath = `./${getConfigPath(configName)}`;

  const config = [{
    ...TEST_SYNTAXES.jsx,
    files: ["**/*.jsx"],
    plugins: {
      "better-tailwindcss": eslintPluginBetterTailwindCSS
    },
    rules: {
      "better-tailwindcss/no-unknown-classes": "warn"
    },
    settings: {
      "better-tailwindcss": major >= 4 ? { entryPoint: configPath } : { tailwindConfig: configPath }
    }
  }] satisfies Linter.Config[];

  // every lint is a linted file. Returns the messages of the last lint
  return (classes: string, times: number = 1) => {
    let messages: Linter.LintMessage[] = [];

    for(let i = 0; i < times; i++){
      messages = linter.verify(`export default () => <div class="${classes}" />;`, config, { filename: join(directory.directory, "index.jsx") });
    }

    return messages.map(({ message }) => message);
  };
}

function getSentClasses() {
  return sentOperations.flatMap(({ args }) => Array.isArray(args[1]) ? args[1] : []);
}

function getContextKeys() {
  return [...new Set(sentOperations.flatMap(({ args }) => typeof args[0] === "object" ? [(args[0] as AsyncContext).contextKey] : []))];
}

function changeFile(path: string, content: string) {
  const timestamp = statSync(path).mtimeMs + 5000;
  writeFileSync(path, content);
  utimesSync(path, timestamp / 1000, timestamp / 1000);
}

function getReleases(contextKey: string) {
  return sentOperations.filter(({ args, name }) => name === "releaseTailwindContext" && args[0] === contextKey);
}

// each limit is the number of linted files without the context after which it is released.
// a class that isn't cached yet makes the worker build the released context again before the next limit
function expectReleaseLimits(limits: number[]) {
  const lintIdle = createLinter(createDirectory(getConfig()));
  const lintOther = createLinter(createDirectory(getConfig()));

  lintIdle("flex");

  const [contextKey] = getContextKeys();

  for(const [rebuild, limit] of limits.entries()){
    lintOther("flex", limit);
    expect(getReleases(contextKey)).toHaveLength(rebuild);

    lintOther("flex");
    expect(getReleases(contextKey)).toHaveLength(rebuild + 1);

    lintIdle(`p-${rebuild + 1}`);
  }
}

beforeEach(() => {
  cache.clear();
  failingReleases.clear();
  sentOperations.length = 0;
});

afterEach(() => {
  for(const directory of directories.splice(0).reverse()){
    directory.cleanUp();
  }
});

describe("tailwind context release", () => {

  it("should release a context once it wasn't used in the last 100 linted files", () => {
    const lintIdle = createLinter(createDirectory(getConfig()));
    const lintOther = createLinter(createDirectory(getConfig()));

    lintIdle("flex");

    const [contextKey] = getContextKeys();

    lintOther("flex", 100);

    expect(getReleases(contextKey)).toHaveLength(0);

    lintOther("flex", 50);

    expect(getReleases(contextKey)).toHaveLength(1);
    expect(getReleases(contextKey)[0].workerPath).toMatch(new RegExp(`tailwind\\.async\\.worker\\.v${major}\\.js$`));
  });

  it("should never release a context that every linted file uses", () => {
    const lint = createLinter(createDirectory(getConfig()));

    lint("flex");

    const [contextKey] = getContextKeys();

    lint("flex", 300);

    expect(getReleases(contextKey)).toHaveLength(0);
  });

  it("should not send classes to the worker again after a released context was built again from unchanged files", () => {
    const lintIdle = createLinter(createDirectory(getConfig()));
    const lintOther = createLinter(createDirectory(getConfig()));

    lintIdle("flex");

    const [contextKey] = getContextKeys();

    lintOther("flex", 101);

    expect(getReleases(contextKey)).toHaveLength(1);

    lintIdle("grid");

    sentOperations.length = 0;

    lintIdle("flex");

    expect(getSentClasses()).not.toContain("flex");
  });

  it("should double the limit every time a released context has to be built again", () => {
    expectReleaseLimits([100, 200, 400]);
  });

  it("should stop doubling the limit at 3,200 linted files", { timeout: 60_000 }, () => {
    expectReleaseLimits([100, 200, 400, 800, 1600, 3200, 3200]);
  });

  it("should pick up a changed config after the context was released", () => {
    const directory = createDirectory(getConfig());
    const lintIdle = createLinter(directory);
    const lintOther = createLinter(createDirectory(getConfig()));

    expect(lintIdle("text-brand")).toEqual([expect.stringContaining("text-brand")]);

    const [contextKey] = getContextKeys();

    lintOther("flex", 101);

    expect(getReleases(contextKey)).toHaveLength(1);

    changeFile(directory.files[getConfigPath("tailwind")].path, getConfigContent(true));

    expect(lintIdle("text-brand")).toEqual([]);
  });

  it("should not try again to release a context when the worker failed to release it", () => {
    const lintIdle = createLinter(createDirectory(getConfig()));
    const lintOther = createLinter(createDirectory(getConfig()));

    lintIdle("flex");

    const [contextKey] = getContextKeys();
    failingReleases.add(contextKey);

    expect(() => lintOther("flex", 300)).not.toThrow();
    expect(getReleases(contextKey)).toHaveLength(1);
  });

  it("should release the contexts of configs that are no longer used", () => {
    const directory = createDirectory({ ...getConfig("first"), ...getConfig("second"), ...getConfig("third") });

    createLinter(directory, "first")("flex");
    createLinter(directory, "second")("flex");

    const [firstContextKey, secondContextKey] = getContextKeys();

    createLinter(directory, "third")("flex", 101);

    expect(getReleases(firstContextKey)).toHaveLength(1);
    expect(getReleases(secondContextKey)).toHaveLength(1);
  });

});
