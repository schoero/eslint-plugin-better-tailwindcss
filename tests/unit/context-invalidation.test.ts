import {
  mkdirSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
  utimesSync,
  writeFileSync
} from "node:fs";
import { dirname, join } from "node:path";

import { loadESLint } from "eslint";
import { RuleTester as OxlintRuleTester } from "oxlint/plugins-dev";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import eslintPluginBetterTailwindCSS from "better-tailwindcss:configs/config.js";
import { noUnknownClasses } from "better-tailwindcss:rules/no-unknown-classes.js";
import {
  getCustomComponentClasses as getCustomComponentClassesFromCss
} from "better-tailwindcss:tailwindcss/custom-component-classes.async.v4.js";
import {
  createGetCustomComponentClasses,
  getCustomComponentClasses
} from "better-tailwindcss:tailwindcss/custom-component-classes.js";
import { createGetPrefix, getPrefix } from "better-tailwindcss:tailwindcss/prefix.js";
import { createGetUnknownClasses, getUnknownClasses } from "better-tailwindcss:tailwindcss/unknown-classes.js";
import { TEST_SYNTAXES } from "better-tailwindcss:tests/utils/lint.js";
import { TestDirectory } from "better-tailwindcss:tests/utils/tmp.js";
import { getNodeVersion, getTailwindCSSVersion } from "better-tailwindcss:tests/utils/version.js";
import { cache, cacheKey } from "better-tailwindcss:utils/cache.js";
import { async, getTailwindConfigPath } from "better-tailwindcss:utils/context.js";
import { resolveJson } from "better-tailwindcss:utils/resolvers.js";
import { loadTailwindContext, releaseTailwindContext } from "better-tailwindcss:utils/tailwind-context.js";
import { getTailwindPackage } from "better-tailwindcss:utils/tailwindcss.js";

import type { RuleTester as ESLintRuleTester } from "eslint";

import type { Context } from "better-tailwindcss:types/rule.js";
import type { AsyncContext } from "better-tailwindcss:utils/context.js";


const classes = ["utility-a", "utility-b"];
const directories: TestDirectory[] = [];

function createDirectory(files: Record<string, string>) {
  const directory = new TestDirectory(files);
  directories.push(directory);
  return directory;
}

// mirrors the setup in createRule(), which checks the files of cached values again for every linted file
function createContext(directory: TestDirectory, entryPoint: string, options: Record<string, unknown> = {}) {
  cache.refresh();

  const packageJsonPath = resolveJson("tailwindcss/package.json", directory.directory)!;
  const ctx = {
    cwd: directory.directory,
    installation: dirname(packageJsonPath),
    options: { entryPoint, ...options },
    version: getTailwindCSSVersion()
  } as unknown as Context;

  createGetCustomComponentClasses(ctx);
  createGetPrefix(ctx);
  createGetUnknownClasses(ctx);

  return ctx;
}

function isCached(asyncCtx: AsyncContext) {
  return classes.every(className => cache.has(cacheKey("unknown-class", asyncCtx.contextKey, className)));
}

// only uses operations that are cached on the host, the cache is intentionally not cleared between calls
function getUnknown(directory: TestDirectory, entryPoint: string) {
  const asyncCtx = async(createContext(directory, entryPoint));
  const { unknownClasses } = getUnknownClasses(asyncCtx, classes);

  expect(isCached(asyncCtx)).toBe(true);

  return unknownClasses;
}

function changeFile(path: string, content: string) {
  const timestamp = statSync(path).mtimeMs + 5000;
  writeFileSync(path, content);
  utimesSync(path, timestamp / 1000, timestamp / 1000);
}

const utility = (name: string) => `@utility ${name} { color: red; }`;

beforeEach(() => {
  cache.clear();
});

afterEach(() => {
  for(const directory of directories.splice(0).reverse()){
    directory.cleanUp();
  }
});

describe.runIf(getTailwindCSSVersion().major >= 4)("tailwind context invalidation", () => {

  it("should invalidate host cached results when the config file changes", () => {
    const directory = createDirectory({ "tailwind.css": `@import "tailwindcss";\n${utility("utility-a")}` });

    expect(getUnknown(directory, "./tailwind.css")).toEqual(["utility-b"]);

    changeFile(directory.files["tailwind.css"].path, `@import "tailwindcss";\n${utility("utility-a")}\n${utility("utility-b")}`);

    expect(getUnknown(directory, "./tailwind.css")).toEqual([]);
  });

  it("should invalidate host cached results when an imported file changes", () => {
    const directory = createDirectory({
      "imported.css": utility("utility-a"),
      "tailwind.css": `@import "tailwindcss";\n@import "./imported.css";`
    });

    expect(getUnknown(directory, "./tailwind.css")).toEqual(["utility-b"]);

    changeFile(directory.files["imported.css"].path, `${utility("utility-a")}\n${utility("utility-b")}`);

    expect(getUnknown(directory, "./tailwind.css")).toEqual([]);
  });

  it("should invalidate host cached results when a nested import is added or changes", () => {
    const directory = createDirectory({
      "imported.css": "",
      "nested.css": utility("utility-b"),
      "tailwind.css": `@import "tailwindcss";\n@import "./imported.css";\n${utility("utility-a")}`
    });

    expect(getUnknown(directory, "./tailwind.css")).toEqual(["utility-b"]);

    changeFile(directory.files["imported.css"].path, `@import "./nested.css";`);

    expect(getUnknown(directory, "./tailwind.css")).toEqual([]);

    changeFile(directory.files["nested.css"].path, "");

    expect(getUnknown(directory, "./tailwind.css")).toEqual(["utility-b"]);
  });

  it("should invalidate host cached results when a plugin changes", () => {
    const directory = createDirectory({
      "plugin.mjs": "export default () => {};",
      "tailwind.css": `@import "tailwindcss";\n@plugin "./plugin.mjs";`
    });

    const asyncCtx = async(createContext(directory, "./tailwind.css"));
    getUnknownClasses(asyncCtx, classes);

    expect(isCached(asyncCtx)).toBe(true);

    changeFile(directory.files["plugin.mjs"].path, "export default () => {};\n");
    cache.refresh();

    expect(isCached(asyncCtx)).toBe(false);
  });

  it("should keep the results of different configs cached side by side", () => {
    const directory = createDirectory({
      "a.css": `@import "tailwindcss";\n${utility("utility-a")}`,
      "ab.css": `@import "tailwindcss";\n${utility("utility-a")}\n${utility("utility-b")}`
    });

    expect(getUnknown(directory, "./a.css")).toEqual(["utility-b"]);
    expect(getUnknown(directory, "./ab.css")).toEqual([]);

    expect(isCached(async(createContext(directory, "./a.css")))).toBe(true);
    expect(isCached(async(createContext(directory, "./ab.css")))).toBe(true);

    expect(getUnknown(directory, "./a.css")).toEqual(["utility-b"]);
  });

  it("should pick up a configured entry point that is created later", () => {
    const directory = createDirectory({});
    const entryPoint = directory.files["tailwind.css"].path;

    expect(async(createContext(directory, "./tailwind.css")).warnings).toContainEqual(expect.objectContaining({ option: "entryPoint" }));
    expect(getUnknown(directory, "./tailwind.css")).toEqual(["utility-a", "utility-b"]);

    writeFileSync(entryPoint, `@import "tailwindcss";\n${utility("utility-a")}`);

    expect(async(createContext(directory, "./tailwind.css")).warnings).not.toContainEqual(expect.objectContaining({ option: "entryPoint" }));
    expect(getUnknown(directory, "./tailwind.css")).toEqual(["utility-b"]);
  });

  it("should cache the prefix and custom component classes on the host until the config changes", () => {
    const directory = createDirectory({ "tailwind.css": `@import "tailwindcss";\n@layer components { .card { color: red; } }` });

    const read = () => {
      const asyncCtx = async(createContext(directory, "./tailwind.css"));
      return { asyncCtx, components: getCustomComponentClasses(asyncCtx).customComponentClasses, prefix: getPrefix(asyncCtx).prefix };
    };

    const { asyncCtx, ...result } = read();

    expect(result).toEqual({ components: ["card"], prefix: "" });
    expect(cache.has(cacheKey("prefix", asyncCtx.contextKey))).toBe(true);
    expect(cache.has(cacheKey("custom-component-classes", asyncCtx.contextKey))).toBe(true);

    changeFile(directory.files["tailwind.css"].path, `@import "tailwindcss" prefix(tw);\n@layer components { .panel { color: red; } }`);

    const { asyncCtx: _, ...changed } = read();

    expect(changed).toEqual({ components: ["panel"], prefix: "tw" });
  });

  it("should not get stuck on circular imports when collecting custom component classes", () => {
    const directory = createDirectory({
      "a.css": `@import "./b.css";\n@layer components { .card { color: red; } }`,
      "b.css": `@import "./a.css";`
    });

    const asyncCtx = async(createContext(directory, "./a.css"));

    expect(getCustomComponentClassesFromCss(asyncCtx)).toEqual(["card"]);
  });

  it("should invalidate host cached results when the worker rebuilds the context", () => {
    const directory = createDirectory({ "tailwind.css": `@import "tailwindcss";\n${utility("utility-a")}` });
    const asyncCtx = async(createContext(directory, "./tailwind.css"));

    getUnknownClasses(asyncCtx, classes);

    // the host checks the files of the next linted file before the change and keeps the memoized modification time
    cache.refresh();
    expect(isCached(asyncCtx)).toBe(true);

    changeFile(directory.files["tailwind.css"].path, `@import "tailwindcss";\n${utility("utility-b")}`);

    // only the worker notices the change and rebuilds the context
    getPrefix(asyncCtx);

    expect(isCached(asyncCtx)).toBe(false);
  });

  it("should cache results computed from a context the worker rebuilt after the host checked the files", () => {
    const directory = createDirectory({ "tailwind.css": `@import "tailwindcss";\n${utility("utility-a")}` });
    const asyncCtx = async(createContext(directory, "./tailwind.css"));

    getUnknownClasses(asyncCtx, classes);

    // the host checks the files of the next linted file before the change and keeps the memoized modification time
    cache.refresh();
    expect(cache.has(asyncCtx.contextKey)).toBe(true);

    changeFile(directory.files["tailwind.css"].path, `@import "tailwindcss";\n${utility("utility-c")}`);

    expect(getUnknownClasses(asyncCtx, ["utility-c"]).unknownClasses).toEqual([]);
    expect(cache.has(cacheKey("unknown-class", asyncCtx.contextKey, "utility-c"))).toBe(true);
  });

  it("should release the previous context when the config resolves to a different context", () => {
    const directory = createDirectory({ "tailwind.css": `@import "tailwindcss";\n${utility("utility-a")}` });
    const previous = async(createContext(directory, "./tailwind.css"));

    getUnknownClasses(previous, classes);

    expect(cache.has(previous.contextKey)).toBe(true);
    expect(isCached(previous)).toBe(true);

    // a tsconfig that is created later changes how the config is resolved, which results in a different context
    writeFileSync(directory.files["tsconfig.json"].path, "{}");

    const current = async(createContext(directory, "./tailwind.css"));

    expect(current.contextKey).not.toBe(previous.contextKey);
    expect(cache.has(previous.contextKey)).toBe(false);
    expect(isCached(previous)).toBe(false);
  });

  it("should check the files again when eslint lints a file again", async () => {
    const directory = createDirectory({
      "index.jsx": `export default () => <div class="utility-a utility-b" />;`,
      "tailwind.css": `@import "tailwindcss";\n${utility("utility-a")}`
    });

    const ESLint = await loadESLint();
    const linter = new ESLint({
      cwd: directory.directory,
      overrideConfig: {
        ...TEST_SYNTAXES.jsx,
        files: ["**/*.jsx"],
        plugins: {
          "better-tailwindcss": eslintPluginBetterTailwindCSS
        },
        rules: {
          "better-tailwindcss/no-unknown-classes": "warn"
        },
        settings: {
          "better-tailwindcss": {
            entryPoint: "./tailwind.css"
          }
        }
      },
      overrideConfigFile: true
    });

    const lint = async () => {
      const [result] = await linter.lintFiles(directory.files["index.jsx"].path);
      return result.messages.map(({ message }) => message);
    };

    expect(await lint()).toEqual([expect.stringContaining("utility-b")]);

    changeFile(directory.files["tailwind.css"].path, `@import "tailwindcss";\n${utility("utility-a")}\n${utility("utility-b")}`);

    expect(await lint()).toEqual([]);
  });

  it.runIf(getNodeVersion().major >= 22)("should check the files again when oxlint lints a file again", () => {
    const directory = createDirectory({ "tailwind.css": `@import "tailwindcss";\n${utility("utility-a")}` });

    const ruleTester = new OxlintRuleTester(TEST_SYNTAXES.jsx) as unknown as ESLintRuleTester;
    const testCase = {
      code: `export default () => <div class="utility-a utility-b" />;`,
      cwd: process.cwd(),
      settings: { "better-tailwindcss": { entryPoint: "./tailwind.css" } }
    };

    ruleTester.run(noUnknownClasses.name, noUnknownClasses.rule, {
      invalid: [{ ...testCase, errors: 1 }],
      valid: []
    });

    changeFile(directory.files["tailwind.css"].path, `@import "tailwindcss";\n${utility("utility-a")}\n${utility("utility-b")}`);

    ruleTester.run(noUnknownClasses.name, noUnknownClasses.rule, {
      invalid: [],
      valid: [testCase]
    });
  });

});

describe("config and plugin reloading", () => {

  const { major } = getTailwindCSSVersion();

  const createConfig = (color: string) => `{ theme: { extend: { colors: { ${color}: "#123456" } } } }`;
  const createPlugin = (color: string) => `({ addUtilities }) => addUtilities({ ".text-${color}": { color: "#123456" } })`;

  // `dependency.<extension>` is what the config or plugin imports
  const formats = [
    { extension: "cjs", name: "commonjs", reExport: `module.exports = require("./dependency.cjs");`, write: (value: string) => `module.exports = ${value};` },
    { extension: "mjs", name: "es module", reExport: `export { default } from "./dependency.mjs";`, write: (value: string) => `export default ${value};` },
    { extension: "mjs", name: "es module with top-level await", reExport: `export default (await import("./dependency.mjs")).default;`, write: (value: string) => `const value = await Promise.resolve(${value});\nexport default value;` },
    { extension: "ts", name: "typescript", reExport: `import value from "./dependency";\nexport default value;`, write: (value: string) => `const value: unknown = ${value};\nexport default value;` },
    // node can't run enums itself
    { extension: "ts", name: "typescript with an enum", reExport: `import value from "./dependency.js";\nexport default value;`, write: (value: string) => `enum Enum { A }\nconst value: unknown = ${value};\nexport default value;` }
  ];

  const types = [
    { create: createConfig, directive: "@config", type: "config" },
    ...major >= 4 ? [{ create: createPlugin, directive: "@plugin", type: "plugin" }] : []
  ];

  const cases = types.flatMap(type => formats.map(format => ({ ...type, ...format })));

  function createProject(files: Record<string, string>, entry: string, directive: string = "@config") {
    return createDirectory({
      "index.jsx": `export default () => <div class="text-brand text-primary" />;`,
      "package.json": "{}",
      "tailwind.css": `@import "tailwindcss";\n${directive} "./${entry}";`,
      ...files
    });
  }

  async function createLinter(cwd: string, entry: string) {
    const ESLint = await loadESLint();
    const linter = new ESLint({
      cwd,
      overrideConfig: {
        ...TEST_SYNTAXES.jsx,
        files: ["**/*.jsx"],
        plugins: {
          "better-tailwindcss": eslintPluginBetterTailwindCSS
        },
        rules: {
          "better-tailwindcss/no-unknown-classes": "warn"
        },
        settings: {
          "better-tailwindcss": major >= 4 ? { entryPoint: "./tailwind.css" } : { tailwindConfig: `./${entry}` }
        }
      },
      overrideConfigFile: true
    });

    return async () => {
      const [result] = await linter.lintFiles(join(cwd, "index.jsx"));
      return result.messages.map(({ message }) => message);
    };
  }

  // changes the color more than once, a file that is only stale from the second change on would otherwise go unnoticed
  async function expectReload(lint: () => Promise<string[]>, path: string, write: (color: string) => string) {
    expect(await lint()).toEqual([expect.stringContaining("text-primary")]);

    changeFile(path, write("primary"));
    expect(await lint()).toEqual([expect.stringContaining("text-brand")]);

    changeFile(path, write("brand"));
    expect(await lint()).toEqual([expect.stringContaining("text-primary")]);
  }

  it.each(cases)("should pick up a changed $name $type", async ({ create, directive, extension, write }) => {
    const entry = `entry.${extension}`;
    const writeColor = (color: string) => write(create(color));
    const directory = createProject({ [entry]: writeColor("brand") }, entry, directive);

    await expectReload(await createLinter(directory.directory, entry), directory.files[entry].path, writeColor);
  });

  it.each(cases)("should pick up a changed file that a $name $type imports", async ({ create, directive, extension, reExport, write }) => {
    const entry = `entry.${extension}`;
    const dependency = `dependency.${extension}`;
    const writeColor = (color: string) => write(create(color));
    const directory = createProject({ [dependency]: writeColor("brand"), [entry]: reExport }, entry, directive);

    await expectReload(await createLinter(directory.directory, entry), directory.files[dependency].path, writeColor);
  });

  it("should pick up a changed file behind an import alias", async () => {
    const writeColor = (color: string) => `export default ${createConfig(color)};`;
    const directory = createProject({
      "entry.mjs": `import preset from "#preset";\nexport default { presets: [preset] };`,
      "package.json": JSON.stringify({ imports: { "#preset": "./preset.mjs" } }),
      "preset.mjs": writeColor("brand")
    }, "entry.mjs");

    await expectReload(await createLinter(directory.directory, "entry.mjs"), directory.files["preset.mjs"].path, writeColor);
  });

  it.each([
    { entry: `import preset from "@acme/preset";\nexport default { presets: [preset] };`, name: "es module", type: "module", write: (color: string) => `export default ${createConfig(color)};` },
    { entry: `module.exports = { presets: [require("@acme/preset")] };`, name: "commonjs", type: "commonjs", write: (color: string) => `module.exports = ${createConfig(color)};` }
  ])("should pick up a changed $name preset from another package of a monorepo", async ({ entry, type, write }) => {
    const config = type === "module" ? "entry.mjs" : "entry.cjs";
    const directory = createProject({
      [config]: entry,
      "packages/preset/index.js": write("brand"),
      "packages/preset/package.json": JSON.stringify({ exports: "./index.js", name: "@acme/preset", type })
    }, config);

    mkdirSync(join(directory.directory, "node_modules/@acme"), { recursive: true });
    symlinkSync(join(directory.directory, "packages/preset"), join(directory.directory, "node_modules/@acme/preset"), "junction");

    await expectReload(await createLinter(directory.directory, config), directory.files["packages/preset/index.js"].path, write);
  });

  it("should pick up a changed config that is linted through a symlinked directory", async () => {
    const writeColor = (color: string) => `module.exports = ${createConfig(color)};`;
    const directory = createProject({ "entry.cjs": writeColor("brand") }, "entry.cjs");

    const link = join(createDirectory({}).directory, "project");
    symlinkSync(directory.directory, link, "dir");

    await expectReload(await createLinter(link, "entry.cjs"), directory.files["entry.cjs"].path, writeColor);
  });

});

describe("config path invalidation", () => {

  it("should build a released tailwind context again", async () => {
    const asyncCtx = { contextKey: "tailwind-context:released" } as AsyncContext;
    let builds = 0;
    const build = async () => ({ build: ++builds });

    await loadTailwindContext(asyncCtx, build);
    await loadTailwindContext(asyncCtx, build);

    expect(builds).toBe(1);
    expect(releaseTailwindContext(asyncCtx.contextKey)).toBe(true);

    await loadTailwindContext(asyncCtx, build);

    expect(builds).toBe(2);
  });

  it("should pick up a configured tsconfig that is created later", () => {
    const directory = createDirectory({});
    const tsconfig = directory.files["tsconfig.app.json"].path;
    const ctx = createContext(directory, "./tailwind.css", { tsconfig: "./tsconfig.app.json" });

    expect(async(ctx).tsconfigPath).toBeUndefined();
    expect(async(ctx).warnings).toContainEqual(expect.objectContaining({ option: "tsconfig" }));

    writeFileSync(tsconfig, "{}");
    cache.refresh();

    expect(async(ctx).tsconfigPath).toBe(tsconfig);
    expect(async(ctx).warnings).not.toContainEqual(expect.objectContaining({ option: "tsconfig" }));
  });


  it("should pick up a default tailwind v3 config that is created later", () => {
    const directory = createDirectory({});
    const request = { configPath: undefined, cwd: directory.directory, version: { major: 3, minor: 4, patch: 0 } };

    expect(getTailwindConfigPath(request).path).toBe("default");

    writeFileSync(directory.files["tailwind.config.js"].path, "module.exports = {};");
    cache.refresh();

    expect(getTailwindConfigPath(request).path).toBe(directory.files["tailwind.config.js"].path);
  });

  it("should pick up a default tsconfig that is created later", () => {
    const directory = createDirectory({});
    const ctx = createContext(directory, "./tailwind.css");

    expect(async(ctx).tsconfigPath).toBeUndefined();

    writeFileSync(directory.files["tsconfig.json"].path, "{}");
    cache.refresh();

    expect(async(ctx).tsconfigPath).toBe(directory.files["tsconfig.json"].path);
  });

  it("should resolve a configured tsconfig again when it is deleted", () => {
    const directory = createDirectory({ "tsconfig.app.json": "{}" });
    const tsconfig = directory.files["tsconfig.app.json"].path;
    const ctx = createContext(directory, "./tailwind.css", { tsconfig: "./tsconfig.app.json" });

    expect(async(ctx).tsconfigPath).toBe(tsconfig);

    unlinkSync(tsconfig);
    cache.refresh();

    expect(async(ctx).tsconfigPath).toBeUndefined();
    expect(async(ctx).warnings).toContainEqual(expect.objectContaining({ option: "tsconfig" }));
  });

  it("should read the tailwind version again when tailwind is updated in place", () => {
    const directory = createDirectory({ "node_modules/tailwindcss/package.json": JSON.stringify({ version: "4.0.0" }) });
    const packageJson = directory.files["node_modules/tailwindcss/package.json"].path;

    expect(getTailwindPackage(directory.directory)?.version).toMatchObject({ major: 4, minor: 0 });

    changeFile(packageJson, JSON.stringify({ version: "4.1.0" }));
    cache.refresh();

    expect(getTailwindPackage(directory.directory)?.version).toMatchObject({ major: 4, minor: 1 });
  });

  it("should resolve tailwind again when pnpm replaces the installed version", () => {
    const directory = createDirectory({ "node_modules/.pnpm/tailwindcss@4.0.0/node_modules/tailwindcss/package.json": JSON.stringify({ version: "4.0.0" }) });
    const link = join(directory.directory, "node_modules/tailwindcss");

    symlinkSync(".pnpm/tailwindcss@4.0.0/node_modules/tailwindcss", link, "dir");

    expect(getTailwindPackage(directory.directory)?.version).toMatchObject({ major: 4, minor: 0 });

    const upgraded = join(directory.directory, "node_modules/.pnpm/tailwindcss@4.1.0/node_modules/tailwindcss");

    mkdirSync(upgraded, { recursive: true });
    writeFileSync(join(upgraded, "package.json"), JSON.stringify({ version: "4.1.0" }));
    unlinkSync(link);
    symlinkSync(".pnpm/tailwindcss@4.1.0/node_modules/tailwindcss", link, "dir");
    rmSync(join(directory.directory, "node_modules/.pnpm/tailwindcss@4.0.0"), { recursive: true });
    cache.refresh();

    expect(getTailwindPackage(directory.directory)?.version).toMatchObject({ major: 4, minor: 1 });
  });

  it("should find tailwind when it is installed after it was not found", () => {
    const directory = new TestDirectory({}, { outsideProject: true });
    directories.push(directory);

    expect(getTailwindPackage(directory.directory)).toBeUndefined();

    mkdirSync(join(directory.directory, "node_modules/tailwindcss"), { recursive: true });
    writeFileSync(join(directory.directory, "node_modules/tailwindcss/package.json"), JSON.stringify({ version: "4.1.0" }));
    cache.refresh();

    expect(getTailwindPackage(directory.directory)?.version).toMatchObject({ major: 4, minor: 1 });
  });

  it("should resolve tailwind again when it is installed closer to the cwd", () => {
    const directory = createDirectory({ "packages/app/index.ts": "" });
    const cwd = join(directory.directory, "packages/app");

    expect(getTailwindPackage(cwd)?.installation).not.toContain(directory.directory);

    mkdirSync(join(cwd, "node_modules/tailwindcss"), { recursive: true });
    writeFileSync(join(cwd, "node_modules/tailwindcss/package.json"), JSON.stringify({ version: "4.1.0" }));
    cache.refresh();

    expect(getTailwindPackage(cwd)?.installation).toBe(join(cwd, "node_modules/tailwindcss"));
  });

});
